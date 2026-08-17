import urllib.request, json

# Test login
req = urllib.request.Request(
    'http://localhost:3000/api/users/login',
    data=json.dumps({"name":"Admin","password":"3128"}).encode(),
    headers={'Content-Type': 'application/json'},
    method='POST'
)
r = urllib.request.urlopen(req)
token = json.loads(r.read().decode())['token']
print('Login OK, token received')

# Test records API
req2 = urllib.request.Request(
    'http://localhost:3000/api/records',
    headers={'Authorization': 'Bearer ' + token}
)
r2 = urllib.request.urlopen(req2)
print('Records status:', r2.status)
print('Records:', r2.read().decode()[:100])

# Test create record
req3 = urllib.request.Request(
    'http://localhost:3000/api/records',
    data=json.dumps({
        "date": "2026-08-17",
        "startTime": "09:00",
        "endTime": "10:00",
        "durationMinutes": 60,
        "level1": "Field",
        "level2": "Valve inspection",
        "level3": "Warranty",
        "note": "Test record"
    }).encode(),
    headers={'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json'},
    method='POST'
)
r3 = urllib.request.urlopen(req3)
print('Create record status:', r3.status)
print('Create record:', r3.read().decode())
