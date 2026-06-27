const https = require('https');
const fs = require('fs');
const path = require('path');

const url = 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=portrait%20of%20a%20middle-aged%20Chinese%20female%20teacher%20with%20glasses%2C%20short%20black%20hair%2C%20wearing%20black%20sweater%20with%20geometric%20pattern%20collar%2C%20professional%20headshot%2C%20dark%20blue%20background%2C%20clean%20minimal%20style&image_size=square_hd';

const outputPath = path.join(__dirname, '..', 'build', 'icon.png');

https.get(url, (res) => {
  if (res.statusCode === 302 || res.statusCode === 301) {
    https.get(res.headers.location, (res2) => {
      const fileStream = fs.createWriteStream(outputPath);
      res2.pipe(fileStream);
      fileStream.on('finish', () => {
        fileStream.close();
        console.log('Icon saved to', outputPath);
      });
    });
  } else {
    const fileStream = fs.createWriteStream(outputPath);
    res.pipe(fileStream);
    fileStream.on('finish', () => {
      fileStream.close();
      console.log('Icon saved to', outputPath);
    });
  }
}).on('error', (err) => {
  console.error('Error downloading icon:', err.message);
});
