const path = require('path');
const fs = require('fs');

async function startServer() {
  const express = require('express');
  const cors = require('cors');
  const tencentcloud = require('tencentcloud-sdk-nodejs-ocr');

  const OcrClient = tencentcloud.ocr.v20181119.Client;

  const app = express();
  const PORT = 0;

  app.use(cors());
  app.use(express.json({ limit: '10mb' }));

  // 加载采分点数据
  let scoringData = [];
  try {
    const dataPath = path.join(__dirname, '..', 'public', 'data', '英语翻译.json');
    const rawData = fs.readFileSync(dataPath, 'utf-8');
    const jsonStr = rawData
      .replace(/^translation_data\s*=\s*/, '')
      .split('\n')
      .filter(line => !line.trim().match(/^#\s*\d{4}年$/))
      .join('\n');
    scoringData = JSON.parse(jsonStr);
    console.log(`加载了 ${scoringData.length} 条采分点数据`);
  } catch (err) {
    console.error('加载采分点数据失败:', err.message);
  }

  // 获取指定年份和题号的数据
  app.get('/api/scoring/:year/:question', (req, res) => {
    const { year, question } = req.params;
    const yearNum = parseInt(year);
    const questionNum = parseInt(question);
    const item = scoringData.find(
      d => d.年份 === yearNum && d.题号 === questionNum
    );
    if (!item) {
      return res.status(404).json({ error: '未找到对应题目' });
    }
    res.json(item);
  });

  // 获取指定年份的所有题目
  app.get('/api/scoring/:year', (req, res) => {
    const { year } = req.params;
    const yearNum = parseInt(year);
    const items = scoringData.filter(d => d.年份 === yearNum);
    if (items.length === 0) {
      return res.status(404).json({ error: '未找到对应年份数据' });
    }
    items.sort((a, b) => a.题号 - b.题号);
    res.json(items);
  });

  // 获取所有年份列表
  app.get('/api/years', (_req, res) => {
    const years = [...new Set(scoringData.map(d => d.年份))].sort((a, b) => b - a);
    res.json(years);
  });

  // 腾讯云 OCR 接口
  app.post('/api/ocr', async (req, res) => {
    try {
      const { imageBase64 } = req.body;
      if (!imageBase64) {
        return res.status(400).json({ error: '缺少图片数据' });
      }

      const SECRET_ID = process.env.TENCENT_SECRET_ID;
      const SECRET_KEY = process.env.TENCENT_SECRET_KEY;
      const REGION = 'ap-guangzhou';

      const client = new OcrClient({
        credential: {
          secretId: SECRET_ID,
          secretKey: SECRET_KEY,
        },
        region: REGION,
        profile: {
          httpProfile: {
            endpoint: 'ocr.tencentcloudapi.com',
          },
        },
      });

      const result = await client.GeneralHandwritingOCR({
        ImageBase64: imageBase64,
      });

      const textDetections = result.TextDetections || [];
      const fullText = textDetections.map(item => item.DetectedText).join('\n');
      const confidence = textDetections.length > 0
        ? (textDetections.reduce((sum, item) => sum + (item.Confidence || 0), 0) / textDetections.length)
        : 0;

      res.json({
        text: fullText,
        confidence: Math.round(confidence * 100) / 100,
        lines: textDetections.length,
      });
    } catch (err) {
      console.error('OCR 处理失败:', err);
      res.status(500).json({
        error: err instanceof Error ? err.message : '识别失败',
      });
    }
  });

  // DeepSeek 评分 API
  app.post('/api/grade', async (req, res) => {
    try {
      const { userTranslation, scoringPoint, originalText, referenceText, wrongTranslations } = req.body;
      if (!userTranslation) {
        return res.status(400).json({ error: '缺少用户译文' });
      }

      const prompt = `你是考研英语一翻译题的阅卷老师。请对以下译文进行从宽评分。

## 原英文句子
${originalText}

## 参考译文
${referenceText}

## 采分点评分标准（共2分）
${scoringPoint.map((p, i) => `${i + 1}. ${p}`).join('\n')}

## 常见错误译法（仅作参考）
${wrongTranslations || '无'}

## 用户译文
${userTranslation}

## 评分原则（请严格遵守）
- 核心意思正确即可，同义替换完全接受
- 翻译腔、轻微语病不扣分
- 采分点核心概念翻译出来即命中
- 采分点覆盖且意思正确 = 2分满分，不要吝啬
- 只有明显漏译核心内容才扣0.5分，明显曲解原意才扣1分

## 能力评估要求
除了评分外，请评估用户在以下五个维度的能力表现（0-100分）：
- 词汇(vocabulary)：单词选择、词义准确性
- 语法(grammar)：句子结构、时态、语态
- 句式(sentenceStructure)：句型变化、复合句处理
- 表达(expression)：表达流畅度、地道程度
- 逻辑(logic)：上下文连贯、逻辑清晰

请严格按以下JSON格式输出评分结果，不要输出任何其他内容，不要有markdown代码块，不要有解释说明：

{
  "score": 数字(0-2),
  "scoringDetails": [
    {
      "point": "采分点内容",
      "matched": true/false,
      "reason": "判断理由",
      "partialMatch": false,
      "partialReason": ""
    }
  ],
  "wrongTranslationsFound": ["错误1", "错误2"],
  "improvementSuggestions": ["建议1", "建议2"],
  "overallComment": "总体评价",
  "abilityMetrics": {
    "vocabulary": 数字(0-100),
    "grammar": 数字(0-100),
    "sentenceStructure": 数字(0-100),
    "expression": 数字(0-100),
    "logic": 数字(0-100)
  }
}`;

      const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.DEEPSEEK_API_KEY}`
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [
            { role: 'system', content: '你是一位从宽评分的考研英语翻译阅卷老师，注重核心意思而非措辞细节。你只返回纯JSON格式结果，不添加任何其他文字。' },
            { role: 'user', content: prompt }
          ],
          temperature: 0.1,
          max_tokens: 3000
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('DeepSeek API 错误:', errorText);
        return res.status(500).json({ error: `DeepSeek API 调用失败: ${response.status}` });
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || '';

      let result;
      try {
        const codeBlockMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
        if (codeBlockMatch) {
          result = JSON.parse(codeBlockMatch[1].trim());
        } else {
          const jsonMatch = content.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            result = JSON.parse(jsonMatch[0]);
          } else {
            throw new Error('无法从响应中提取JSON');
          }
        }
      } catch (parseErr) {
        console.error('JSON 解析失败:', parseErr);
        return res.status(500).json({
          error: 'AI 返回格式错误',
          raw: content.substring(0, 1000)
        });
      }

      res.json(result);
    } catch (err) {
      console.error('评分失败:', err);
      res.status(500).json({
        error: err instanceof Error ? err.message : '服务器内部错误'
      });
    }
  });

  // 整年一次性评分
  app.post('/api/grade-year', async (req, res) => {
    try {
      const { year, fullTranslation, items } = req.body;

      if (!year || !fullTranslation) {
        return res.status(400).json({ error: '缺少年份或译文' });
      }
      if (!items || items.length === 0) {
        return res.status(400).json({ error: '缺少题目数据' });
      }

      const questionsInfo = items.map((item) => `
### 第${item.题号}题
英文原句：${item.英文原句}
参考译文：${item.官方参考译文}
采分点1（0.5分）：${item['采分点1（0.5分）']}
采分点2（0.5分）：${item['采分点2（0.5分）']}
采分点3（1分）：${item['采分点3（1分）']}
常见错误译法：${item['常见错误译法（扣分点）'] || '无'}
`).join('\n');

      const prompt = `你是考研英语一翻译题的阅卷老师。用户提交了第${year}年全部5道翻译题（46-50题）的译文，请逐题从宽评分。

## 用户提交的完整译文
${fullTranslation}

## 第${year}年全部5道题的评分标准
${questionsInfo}

## 评分原则（请严格遵守）
- 核心意思正确即可，同义替换完全接受
- 翻译腔、轻微语病不扣分
- 采分点核心概念翻译出来即命中
- 采分点覆盖且意思正确 = 2分满分，不要吝啬
- 只有明显漏译核心内容才扣0.5分，明显曲解原意才扣1分

## 能力评估要求
除了评分外，请评估用户在以下五个维度的能力表现（0-100分）：
- 词汇(vocabulary)：单词选择、词义准确性
- 语法(grammar)：句子结构、时态、语态
- 句式(sentenceStructure)：句型变化、复合句处理
- 表达(expression)：表达流畅度、地道程度
- 逻辑(logic)：上下文连贯、逻辑清晰

请严格按以下JSON格式输出评分结果，不要输出任何其他内容，不要有markdown代码块，不要有解释说明：

{
  "results": [
    {
      "question": 46,
      "score": 0,
      "userTranslation": "用户的翻译内容",
      "scoringDetails": [
        {
          "point": "采分点内容",
          "matched": true/false,
          "reason": "判断理由",
          "partialMatch": false,
          "partialReason": ""
        }
      ],
      "wrongTranslationsFound": [],
      "improvementSuggestions": [],
      "overallComment": "总体评价",
      "abilityMetrics": {
        "vocabulary": 数字(0-100),
        "grammar": 数字(0-100),
        "sentenceStructure": 数字(0-100),
        "expression": 数字(0-100),
        "logic": 数字(0-100)
      }
    }
  ],
  "totalScore": 0,
  "maxScore": 10
}`;

      const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.DEEPSEEK_API_KEY}`
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [
            { role: 'system', content: '你是一位从宽评分的考研英语翻译阅卷老师，注重核心意思而非措辞细节。你只返回纯JSON格式结果，不添加任何其他文字。' },
            { role: 'user', content: prompt }
          ],
          temperature: 0.1,
          max_tokens: 8000
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('DeepSeek API 错误:', errorText);
        return res.status(500).json({ error: `DeepSeek API 调用失败: ${response.status}` });
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || '';

      let result;
      try {
        const codeBlockMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
        if (codeBlockMatch) {
          result = JSON.parse(codeBlockMatch[1].trim());
        } else {
          const jsonMatch = content.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            result = JSON.parse(jsonMatch[0]);
          } else {
            throw new Error('无法从响应中提取JSON');
          }
        }
      } catch (parseErr) {
        console.error('JSON 解析失败:', parseErr);
        return res.status(500).json({
          error: 'AI 返回格式错误',
          raw: content.substring(0, 1000)
        });
      }

      res.json(result);
    } catch (err) {
      console.error('整年评分失败:', err);
      res.status(500).json({
        error: err instanceof Error ? err.message : '服务器内部错误'
      });
    }
  });

  // 学习报告 API
  app.post('/api/study-report', async (req, res) => {
    try {
      const { records, totalQuestions, totalYears, averageScore, trendData, abilityData, yearStats, prediction } = req.body;

      if (!records || records.length === 0) {
        return res.status(400).json({ error: '缺少答题记录' });
      }

      const recordsSummary = records.map(r => `
年份：${r.year}年
题号：第${r.question}题
用户译文：${r.userTranslation}
得分：${r.score}/${r.maxScore}
评价：${r.overallComment}
`).join('\n');

      const abilitySummary = abilityData.map(a => `${a.subject}: ${a.score}分`).join(', ');

      const trendSummary = trendData.map(t => `${t.date}: ${t.score.toFixed(2)}分`).join('; ');

      const prompt = `你是一位专业的考研英语翻译学习分析专家。请根据以下用户的翻译答题记录，生成一份详细的学习分析报告。

## 用户基本情况
- 已做题目数：${totalQuestions}道
- 覆盖年份：${totalYears}年
- 平均得分：${averageScore.toFixed(2)}分（满分2分）

## 用户答题记录摘要
${recordsSummary}

## 能力分析数据
${abilitySummary}

## 得分趋势
${trendSummary}

## 历年答题统计
${JSON.stringify(yearStats)}

## 分数预测
预测分数：${prediction.predictedScore.toFixed(1)}分，置信度：${(prediction.confidence * 100).toFixed(0)}%

## 分析要求
请从以下五个维度分析用户的翻译能力：词汇、语法、句式、表达、逻辑

## 输出格式要求
请严格按以下JSON格式输出分析结果，不要输出任何其他内容，不要有markdown代码块，不要有解释说明：

{
  "strengths": ["优势1", "优势2", "优势3"],
  "weaknesses": ["不足1", "不足2", "不足3"],
  "suggestions": ["建议1", "建议2", "建议3"]
}`;

      const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.DEEPSEEK_API_KEY}`
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [
            { role: 'system', content: '你是一位专业的考研英语翻译学习分析专家，擅长分析学生的翻译能力并给出具体的改进建议。你只返回纯JSON格式结果，不添加任何其他文字。' },
            { role: 'user', content: prompt }
          ],
          temperature: 0.1,
          max_tokens: 4000
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('DeepSeek API 错误:', errorText);
        return res.status(500).json({ error: `DeepSeek API 调用失败: ${response.status}` });
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || '';

      let result;
      try {
        const codeBlockMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
        if (codeBlockMatch) {
          result = JSON.parse(codeBlockMatch[1].trim());
        } else {
          const jsonMatch = content.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            result = JSON.parse(jsonMatch[0]);
          } else {
            throw new Error('无法从响应中提取JSON');
          }
        }
      } catch (parseErr) {
        console.error('JSON 解析失败:', parseErr);
        return res.status(500).json({
          error: 'AI 返回格式错误',
          raw: content.substring(0, 1000)
        });
      }

      res.json(result);
    } catch (err) {
      console.error('生成学习报告失败:', err);
      res.status(500).json({
        error: err instanceof Error ? err.message : '服务器内部错误'
      });
    }
  });

  // 健康检查
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  return new Promise((resolve) => {
    const server = app.listen(0, () => {
      const port = server.address().port;
      resolve(port);
    });
  });
}

module.exports = { startServer };
