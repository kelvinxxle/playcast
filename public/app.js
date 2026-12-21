async function checkServer() {
    const status = document.getElementById('server-status');

    try {
        const response = await fetch('/api/health');

        if (!response.ok) {
            throw new Error('Server request failed');
        }

        const data = await response.json();
        status.textContent = data.message;
    } catch (error) {
        status.textContent = 'Unable to connect to the server.';
        console.error(error);
    }
    
}

checkServer();