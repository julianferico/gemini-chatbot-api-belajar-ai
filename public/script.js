document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('chat-form');
  const input = document.getElementById('user-input');
  const chatBox = document.getElementById('chat-box');

  const conversation = [];

  function escapeHtml(text) {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatMessageText(text) {
    const escaped = escapeHtml(text);
    const withBold = escaped.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    const paragraphs = withBold
      .split(/\n{2,}/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .map((line) => line.replace(/\n/g, '<br>'))
      .map((line) => `<p>${line}</p>`)
      .join('');
    return paragraphs || '<p></p>';
  }

  function createMessageElement(role, text) {
    const messageEl = document.createElement('div');
    messageEl.className = `chat-message ${role}`;
    messageEl.innerHTML = formatMessageText(text);
    return messageEl;
  }

  function appendMessage(role, text) {
    const messageEl = createMessageElement(role, text);
    chatBox.appendChild(messageEl);
    chatBox.scrollTop = chatBox.scrollHeight;
    return messageEl;
  }

  function updateMessage(element, text, isError = false) {
    element.innerHTML = formatMessageText(text);
    if (isError) {
      element.classList.add('error');
    } else {
      element.classList.remove('error');
    }
    chatBox.scrollTop = chatBox.scrollHeight;
  }

  async function postConversation(body) {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Server error: ${response.status} ${text}`);
    }

    const data = await response.json();
    if (!data || typeof data.result !== 'string') {
      throw new Error('No result returned from API');
    }

    return data.result;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const userText = input.value.trim();
    if (!userText) {
      return;
    }

    input.value = '';
    input.disabled = true;

    appendMessage('user', userText);
    conversation.push({ role: 'user', text: userText });

    const thinkingEl = appendMessage('model', 'Thinking...');

    try {
      const result = await postConversation({ conversation });

      if (!result.trim()) {
        updateMessage(thinkingEl, 'Sorry, no response received.', true);
        return;
      }

      updateMessage(thinkingEl, result);
      conversation.push({ role: 'model', text: result });
    } catch (error) {
      console.error(error);
      const message =
        error.message === 'No result returned from API'
          ? 'Sorry, no response received.'
          : 'Failed to get response from server.';
      updateMessage(thinkingEl, message, true);
    } finally {
      input.disabled = false;
      input.focus();
    }
  });
});
