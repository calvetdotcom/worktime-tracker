import urllib.request
try:
    r = urllib.request.urlopen('http://localhost:3000/')
    print('Root status:', r.status)
except Exception as e:
    print('Root error:', e)

try:
    r = urllib.request.urlopen('http://localhost:3000/api/users/login')
    print('Login GET status:', r.status)
except Exception as e:
    print('Login GET error:', e)
