document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const uploadZone = document.getElementById('uploadZone');
    const fileInput = document.getElementById('fileInput');
    const manualTitle = document.getElementById('manualTitle');
    const manualText = document.getElementById('manualText');
    const btnManualSubmit = document.getElementById('btnManualSubmit');
    const ingestStatus = document.getElementById('ingestStatus');
    const sourcesList = document.getElementById('sourcesList');
    const btnRefreshSources = document.getElementById('btnRefreshSources');
    
    const chatViewport = document.getElementById('chatViewport');
    const queryInput = document.getElementById('queryInput');
    const btnSubmitQuery = document.getElementById('btnSubmitQuery');

    // Trigger file browse on click
    uploadZone.addEventListener('click', () => fileInput.click());

    // File change handler
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) handleFileUpload(file);
    });

    // Drag & Drop
    uploadZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadZone.style.borderColor = 'var(--color-teal)';
        uploadZone.style.background = 'rgba(0, 242, 254, 0.05)';
    });

    uploadZone.addEventListener('dragleave', () => {
        uploadZone.style.borderColor = 'var(--border-color)';
        uploadZone.style.background = 'transparent';
    });

    uploadZone.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadZone.style.borderColor = 'var(--border-color)';
        uploadZone.style.background = 'transparent';
        
        const file = e.dataTransfer.files[0];
        if (file) handleFileUpload(file);
    });

    // Manual text submission
    btnManualSubmit.addEventListener('click', async () => {
        const title = manualTitle.value.trim();
        const text = manualText.value.trim();
        
        if (!text) {
            showStatus('Please paste some text first.', 'error');
            return;
        }

        const formData = new FormData();
        formData.append('text_content', text);
        formData.append('filename', title || 'manual_input_' + Date.now() + '.txt');

        btnManualSubmit.disabled = true;
        showStatus('Indexing clinical text...', 'success');

        try {
            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            });
            const result = await response.json();
            
            if (response.ok && result.success) {
                showStatus(`Indexed text successfully into ${result.chunks} chunks.`, 'success');
                manualTitle.value = '';
                manualText.value = '';
                loadSources();
            } else {
                showStatus(result.detail || 'Failed to index text.', 'error');
            }
        } catch (err) {
            showStatus('Error indexing text: ' + err.message, 'error');
        } finally {
            btnManualSubmit.disabled = false;
        }
    });

    // Query submission
    btnSubmitQuery.addEventListener('click', submitQuery);
    queryInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') submitQuery();
    });

    btnRefreshSources.addEventListener('click', loadSources);

    // Initial load
    loadSources();

    // --- Helper Functions ---

    function showStatus(msg, type) {
        ingestStatus.textContent = msg;
        ingestStatus.className = 'status-message ' + type;
    }

    async function handleFileUpload(file) {
        const formData = new FormData();
        formData.append('file', file);

        showStatus(`Uploading and parsing ${file.name}...`, 'success');
        
        try {
            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            });
            const result = await response.json();
            
            if (response.ok && result.success) {
                showStatus(`Uploaded ${file.name} successfully (${result.chunks} chunks).`, 'success');
                loadSources();
            } else {
                showStatus(result.detail || 'Upload failed.', 'error');
            }
        } catch (err) {
            showStatus('Network error uploading file: ' + err.message, 'error');
        }
    }

    async function loadSources() {
        try {
            const response = await fetch('/api/sources');
            const data = await response.json();
            
            sourcesList.innerHTML = '';
            
            if (data.sources && data.sources.length > 0) {
                data.sources.forEach(src => {
                    const item = document.createElement('div');
                    item.className = 'source-item';
                    
                    const icon = src.toLowerCase().endsWith('.pdf') ? '📄' : '📝';
                    item.innerHTML = `<span class="source-icon">${icon}</span> <span>${src}</span>`;
                    sourcesList.appendChild(item);
                });
            } else {
                sourcesList.innerHTML = '<p class="empty-message">No active sources loaded.</p>';
            }
        } catch (err) {
            console.error('Failed to load active sources:', err);
        }
    }

    async function submitQuery() {
        const query = queryInput.value.trim();
        if (!query) return;

        // Add user message to UI
        addMessage(query, 'user-message');
        queryInput.value = '';

        // Add typing indicator
        const typingId = addMessage('Analyzing context and generating response...', 'assistant-message typing');
        
        // Disable input
        queryInput.disabled = true;
        btnSubmitQuery.disabled = true;

        try {
            const response = await fetch('/api/query', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ query: query })
            });
            
            const result = await response.json();
            removeMessage(typingId);

            if (response.ok && !result.error) {
                renderAssistantResponse(result);
            } else {
                addMessage(result.error || result.detail || 'An error occurred.', 'assistant-message');
            }
        } catch (err) {
            removeMessage(typingId);
            addMessage('Failed to contact medical RAG server: ' + err.message, 'assistant-message');
        } finally {
            queryInput.disabled = false;
            btnSubmitQuery.disabled = false;
            queryInput.focus();
        }
    }

    function addMessage(text, className) {
        const msgDiv = document.createElement('div');
        const id = 'msg_' + Date.now();
        msgDiv.id = id;
        msgDiv.className = `chat-message ${className}`;
        msgDiv.textContent = text;
        chatViewport.appendChild(msgDiv);
        chatViewport.scrollTop = chatViewport.scrollHeight;
        return id;
    }

    function removeMessage(id) {
        const el = document.getElementById(id);
        if (el) el.remove();
    }

    function renderAssistantResponse(result) {
        const msgDiv = document.createElement('div');
        msgDiv.className = 'chat-message assistant-message';
        
        const contentDiv = document.createElement('div');
        contentDiv.className = 'message-content';
        
        // Simple citation formatting
        let answerText = result.answer;
        
        contentDiv.innerHTML = answerText;
        msgDiv.appendChild(contentDiv);
        
        // Append citations footer if present
        if (result.sources && result.sources.length > 0) {
            const citePanel = document.createElement('div');
            citePanel.className = 'citations-panel';
            citePanel.innerHTML = '<div class="citations-title">Cited Medical References:</div>';
            
            const uniqueSources = {};
            result.sources.forEach(src => {
                if (src.source) {
                    uniqueSources[src.source] = true;
                }
            });
            
            const sourceKeys = Object.keys(uniqueSources);
            if (sourceKeys.length > 0) {
                sourceKeys.forEach((src, idx) => {
                    const citeItem = document.createElement('div');
                    citeItem.className = 'citation-item';
                    citeItem.innerHTML = `<span>[${idx + 1}]</span> <span>${src}</span>`;
                    citePanel.appendChild(citeItem);
                });
                msgDiv.appendChild(citePanel);
            }
        }
        
        chatViewport.appendChild(msgDiv);
        chatViewport.scrollTop = chatViewport.scrollHeight;
    }
});
