const crypto = require('crypto');

const hmac = (key, msg) => {
  return crypto
    .createHmac('sha256', key)
    .update(Buffer.from(msg, 'utf8'))
    .digest();
};

const getAuthorization = async ({
  secretId,
  secretKey,
  payload,
  service,
  host,
  timestamp,
  action,
  version,
  region,
}) => {
  const date = new Date(timestamp * 1000).toISOString().substring(0, 10);
  const algorithm = 'TC3-HMAC-SHA256';

  const hashedRequestPayload = crypto
    .createHash('sha256')
    .update(payload)
    .digest('hex');

  const httpRequestMethod = 'POST';
  const canonicalUri = '/';
  const canonicalQueryString = '';
  const canonicalHeaders = [
    `content-type:application/json`,
    `host:${host}`,
    `x-tc-action:${action}`,
    `x-tc-region:${region}`,
    `x-tc-timestamp:${timestamp}`,
    `x-tc-version:${version}`,
  ].sort().join('\n') + '\n';
  
  const signedHeaders = ['content-type', 'host', 'x-tc-action', 'x-tc-region', 'x-tc-timestamp', 'x-tc-version'].sort().join(';');

  const canonicalRequest =
    httpRequestMethod + '\n' +
    canonicalUri + '\n' +
    canonicalQueryString + '\n' +
    canonicalHeaders + '\n' +
    signedHeaders + '\n' +
    hashedRequestPayload;

  const hashedCanonicalRequest = crypto
    .createHash('sha256')
    .update(canonicalRequest)
    .digest('hex');

  const credentialScope = date + '/' + service + '/' + 'tc3_request';
  const stringToSign =
    algorithm + '\n' +
    timestamp + '\n' +
    credentialScope + '\n' +
    hashedCanonicalRequest;

  const kDate = hmac(Buffer.from('TC3' + secretKey, 'utf8'), date);
  const kService = hmac(kDate, service);
  const kSigning = hmac(kService, 'tc3_request');

  const signature = hmac(kSigning, stringToSign).toString('hex');
  const authorization =
    algorithm + ' ' +
    'Credential=' + secretId + '/' + credentialScope + ', ' +
    'SignedHeaders=' + signedHeaders + ', ' +
    'Signature=' + signature;

  return authorization;
};

module.exports = { getAuthorization };
