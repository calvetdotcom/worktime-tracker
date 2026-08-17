import urllib.request
import json

try:
    data = json.dumps({"name": "Admin", "password": "3128"}).encode()
    req = urllib.request.Request(
        'http://localhost:3000/api/users/login',
        data=data,
        headers={'Content-Type': 'application/json'},
        method='POST'
    )
    resp = urllib.request.urlopen(req)
    print('Status:', resp.status)
    print('Response:', resp.read().decode())
except Exception as e:
    print('Error:', e)
    if hasattr(e, 'code'):
        print('HTTP Status:', e.code)
        print('Response:', e.read().decode())
