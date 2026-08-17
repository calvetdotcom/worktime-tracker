import urllib.request, json

req = urllib.request.Request(
    'http://localhost:3000/api/users/login',
    data=json.dumps({"name":"Admin","password":"3128"}).encode(),
    headers={'Content-Type': 'application/json'},
    method='POST'
)
try:
    r = urllib.request.urlopen(req)
    print('Port 3000 status:', r.status)
    print('Response:', r.read().decode())
except Exception as e:
    print('Port 3000 error:', e)
