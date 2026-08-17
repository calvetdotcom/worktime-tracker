import urllib.request, json
req = urllib.request.Request(
    'http://localhost:3002/api/users/login',
    data=json.dumps({"name":"Admin","password":"3128"}).encode(),
    headers={'Content-Type': 'application/json'},
    method='POST'
)
r = urllib.request.urlopen(req)
print(r.status, r.read().decode())
