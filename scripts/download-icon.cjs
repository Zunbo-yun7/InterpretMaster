const https = require('https');
const fs = require('fs');
const path = require('path');

const url = 'https://aka.doubaocdn.com/s/YMrK1wg0DA';

const outputPath = path.join(__dirname, '..', 'build', 'icon.png');

function download(url, dest) {
  https.get(url, (res) => {
    if (res.statusCode === 302 || res.statusCode === 301) {
      download(res.headers.location, dest);
    } else {
      const fileStream = fs.createWriteStream(dest);
      res.pipe(fileStream);
      fileStream.on('finish', () => {
        fileStream.close();
        console.log('Icon saved to', dest);
      });
    }
  }).on('error', (err) => {
    console.error('Error downloading icon:', err.message);
  });
}

download(url, outputPath);
