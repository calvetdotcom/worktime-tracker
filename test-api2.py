import urllib.request

# Test GET to login (should 404 or 405, not 500)
try:
    r = urllib.request.urlopen('http://localhost:3000/api/users/login')
    print('GET login status:', r.status)
except Exception as e:
    print('GET login error:', e)

# Test POST with valid JSON
try:
    req = urllib.request.Request(
        'http://localhost:3000/api/users/login',
        data=b'{}',
        headers={'Content-Type': 'application/json'},
        method='POST'
    )
    r = urllib.request.urlopen(req)
    print('POST empty JSON status:', r.status)
    print('Response:', r.read().decode())
except Exception as e:
    print('POST empty JSON error:', e)
    if hasattr(e, 'code'):
        print('HTTP Status:', e.code)
        try:
            print('Response:', e.read().decode())
        except:
            pass

# Test POST with valid credentials
try:
    import json
    req = urllib.request.Request(
        'http://localhost:3000/api/users/login',
        data=json.dumps({"name": "Admin", "password": "3128"}).encode(),
        headers={'Content-Type': 'application/json'},
        method='POST'
    )
    r = urllib.request.urlopen(req)
    print('POST valid creds status:', r.status)
    print('Response:', r.read().decode())
except Exception as e:
    print('POST valid creds error:', e)
    if hasattr(e, 'code'):
        print('HTTP Status:', e.code)
        try:
            print('Response:', e.read().decode())
        except:
            pass
