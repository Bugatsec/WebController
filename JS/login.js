document.getElementById('loginForm').addEventListener('submit', async function (event) {
  event.preventDefault();

  var username = document.getElementById('username').value;
  var password = document.getElementById('password').value;
  var errorEl = document.getElementById('loginError');
  var button = document.getElementById('loginBtn');

  errorEl.textContent = '';
  button.disabled = true;
  button.textContent = 'Signing in...';

  try {
    var response = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: username, password: password })
    });

    if (response.ok) {
      window.location.replace('/app.html');
      return;
    }

    var data = {};
    try {
      data = await response.json();
    } catch (e) {
      data = {};
    }
    errorEl.textContent = data.error || 'Invalid username or password';
  } catch (e) {
    errorEl.textContent = 'Unable to connect. Please try again.';
  }

  button.disabled = false;
  button.textContent = 'Login';
});
