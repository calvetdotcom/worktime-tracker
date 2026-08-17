import urllib.request, json
req = urllib.request.Request('http://localhost:3001/test', data=json.dumps({"a":1}).encode(), headers={'Content-Type': 'application/json'}, method='POST')
r = urllib.request.urlopen(req)
print(r.status, r.read().decode())
