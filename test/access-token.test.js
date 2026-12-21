var assert = require('assert');
var axios = require('axios');
var querystring = require('querystring');
var Auth0Strategy = require('../lib');

function getAccessToken(strategy) {
  return new Promise(function (resolve) {
    strategy._getAccessToken(function (err, accessToken, idToken) {
      resolve({ err: err, accessToken: accessToken, idToken: idToken });
    });
  });
}

describe('auth0 strategy _getAccessToken', function () {
  var originalAdapter;

  beforeEach(function () {
    originalAdapter = axios.defaults.adapter;

    this.strategy = new Auth0Strategy({
        domain:       'test.auth0.com',
        clientID:     'testid',
        clientSecret: 'testsecret',
        callbackURL:  '/callback'
      },
      function(accessToken, idToken, profile, done) {}
    );
  });

  afterEach(function () {
    axios.defaults.adapter = originalAdapter;
  });

  it('should request a client credentials token and pass back the tokens', function () {
    var request;

    axios.defaults.adapter = function (config) {
      request = config;
      return Promise.resolve({
        data: { access_token: 'the-access-token', id_token: 'the-id-token' },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: config,
        request: {}
      });
    };

    return getAccessToken(this.strategy).then(function (result) {
      assert.strictEqual(result.err, null);
      assert.strictEqual(result.accessToken, 'the-access-token');
      assert.strictEqual(result.idToken, 'the-id-token');

      assert.strictEqual(request.method, 'post');
      assert.strictEqual(request.url, 'https://test.auth0.com/oauth/token');
      assert.deepStrictEqual(Object.assign({}, querystring.parse(request.data)), {
        client_id: 'testid',
        client_secret: 'testsecret',
        type: 'web_server',
        grant_type: 'client_credentials'
      });
      assert.ok(request.headers.get('Auth0-Client'));
    });
  });

  it('should pass the error to the callback when the request fails', function () {
    axios.defaults.adapter = function () {
      return Promise.reject(new Error('request failed'));
    };

    return getAccessToken(this.strategy).then(function (result) {
      assert.strictEqual(result.err.message, 'request failed');
      assert.strictEqual(result.accessToken, undefined);
      assert.strictEqual(result.idToken, undefined);
    });
  });
});
