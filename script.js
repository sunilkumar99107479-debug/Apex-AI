const chatArea = document.getElementById("chat-area");
const welcome = document.getElementById("welcome");
const userInput = document.getElementById("user-input");
const sendBtn = document.getElementById("send-btn");
const stopBtn = document.getElementById("stop-btn");

let currentController = null;

let chatHistory = [];

// SAFE LOCAL STORAGE LOADER
function loadSafeJSON(key, fallback = []) {
    try {
        const savedData = localStorage.getItem(key);

        if (!savedData) {
            return fallback;
        }

        const parsedData = JSON.parse(savedData);

        if (!Array.isArray(parsedData)) {
            console.warn(`Invalid data format in ${key}`);
            return fallback;
        }

        return parsedData;

    } catch (error) {
        console.warn(`Invalid data in ${key}:`, error);
        return fallback;
    }
}

// CHAT SYSTEM
let allChats = loadSafeJSON("apexChats");

// APEX AI FOLDER SYSTEM
let allFolders = loadSafeJSON("apexFolders");

let activeFolderId = null;
// SAFE LOCAL STORAGE SAVE
function saveLocalData(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
        return true;
    } catch (error) {
        console.error(`Save Error (${key}):`, error);
        alert("Data save नहीं हो पाया। Browser storage चेक करें।");
        return false;
    }
}

function createFolder() {
    const folderName = prompt("Enter folder name:");

    if (!folderName || !folderName.trim()) return;

    const folder = {
        id: Date.now(),
        name: folderName.trim()
    };

    allFolders.push(folder);

    if (!saveLocalData("apexFolders", allFolders)) {
    allFolders.pop();
    return;
}

    renderFolders();
}


function renderFolders() {
    const folderList = document.getElementById("folder-list");

    if (!folderList) return;

    folderList.innerHTML = "";

    // ALL CHATS
    const allChatsItem = document.createElement("div");
    allChatsItem.className = "folder-item";

    if (activeFolderId === null) {
        allChatsItem.classList.add("active");
    }

    allChatsItem.textContent = "💬 All Chats";

    allChatsItem.addEventListener("click", () => {
        activeFolderId = null;
        renderFolders();
        renderChatHistory();
    });

    folderList.appendChild(allChatsItem);

    // FOLDERS
    allFolders.forEach(folder => {
        const item = document.createElement("div");
        item.className = "folder-item";

        if (activeFolderId === folder.id) {
            item.classList.add("active");
        }

        const name = document.createElement("span");
        name.className = "folder-name";
        name.textContent = "📁 " + folder.name;

        const actions = document.createElement("span");
        actions.className = "folder-actions";

        const editBtn = document.createElement("span");
        editBtn.textContent = "✏️";
        editBtn.title = "Rename Folder";

        editBtn.addEventListener("click", event => {
            event.stopPropagation();
            renameFolder(folder.id);
        });

        const deleteBtn = document.createElement("span");
        deleteBtn.textContent = "🗑️";
        deleteBtn.title = "Delete Folder";

        deleteBtn.addEventListener("click", event => {
            event.stopPropagation();
            deleteFolder(folder.id);
        });

        actions.appendChild(editBtn);
        actions.appendChild(deleteBtn);

        item.appendChild(name);
        item.appendChild(actions);

        item.addEventListener("click", () => {
            activeFolderId = folder.id;
            renderFolders();
            renderChatHistory();
        });

        folderList.appendChild(item);
    });
}


function renameFolder(folderId) {
    const folder = allFolders.find(
        item => item.id === folderId
    );

    if (!folder) return;

    const newName = prompt(
        "Enter new folder name:",
        folder.name
    );

    if (newName === null || !newName.trim()) return;
    const oldName = folder.name;

    folder.name = newName.trim();

   if (!saveLocalData("apexFolders", allFolders)) {
    folder.name = oldName;
    return;
}

    renderFolders();
}

function deleteFolder(folderId) {
    const folder = allFolders.find(
        item => item.id === folderId
    );

    if (!folder) return;

    const confirmDelete = confirm(
        `Delete folder "${folder.name}"? Chats will be kept in All Chats.`
    );

    if (!confirmDelete) return;

    // Backup existing data
    const oldFolders = [...allFolders];
    const oldChats = allChats.map(chat => ({ ...chat }));

    // Prepare updated data
    const updatedFolders = allFolders.filter(
        item => item.id !== folderId
    );

    const updatedChats = allChats.map(chat => ({
        ...chat,
        folderId: chat.folderId === folderId
            ? null
            : chat.folderId
    }));

    // Save chats first
    if (!saveLocalData("apexChats", updatedChats)) {
        return;
    }

    // Save folders
    if (!saveLocalData("apexFolders", updatedFolders)) {
        saveLocalData("apexChats", oldChats);
        return;
    }

    // Update application data
    allFolders = updatedFolders;
    allChats = updatedChats;

    if (activeFolderId === folderId) {
        activeFolderId = null;
    }

    renderFolders();
    renderChatHistory();
}


let currentChatId = null;
let lastUserMessage = "";

function saveChat() {
    if (chatHistory.length === 0) return;

    if (!currentChatId) {
        currentChatId = Date.now();
    }

    let existingChat = allChats.find(
        chat => chat.id === currentChatId
    );

    if (existingChat) {
        existingChat.messages = [...chatHistory];
        existingChat.updatedAt = new Date().toISOString();
    } else {
        allChats.unshift({
            id: currentChatId,
            title: chatHistory[0].text.slice(0, 30),
            messages: [...chatHistory],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        });
    }

    try {
        localStorage.setItem("apexChats", JSON.stringify(allChats));
    } catch (error) {
        console.error("Chat Save Error:", error);
        alert("Chat save नहीं हो पाई। Browser storage उपलब्ध नहीं है।");
    }

    renderChatHistory();
}



function renderChatHistory() {
    const list = document.getElementById("chat-history-list");
    const searchInput = document.getElementById("chat-search");

    if (!list) return;

    list.innerHTML = "";

    const searchText = searchInput
        ? searchInput.value.toLowerCase().trim()
        : "";

    const now = new Date();
    const today = new Date(now);
    today.setHours(0, 0, 0, 0);

    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);

    const last7Days = new Date(today);
    last7Days.setDate(today.getDate() - 7);

    const groups = {
        "📌 Pinned": [],
        "Today": [],
        "Yesterday": [],
        "Previous 7 Days": [],
        "Older": []
    };

    allChats.forEach(chat => {
        if (
    activeFolderId !== null &&
    chat.folderId !== activeFolderId
) {
    return;
}
        const title = (chat.title || "New Chat").toLowerCase();

        if (!title.includes(searchText)) return;

        if (chat.isPinned) {
            groups["📌 Pinned"].push(chat);
            return;
        }

        const chatDate = new Date(
            chat.updatedAt || chat.createdAt || 0
        );

        if (isNaN(chatDate.getTime())) {
            groups["Older"].push(chat);
        } else if (chatDate >= today) {
            groups["Today"].push(chat);
        } else if (chatDate >= yesterday) {
            groups["Yesterday"].push(chat);
        } else if (chatDate >= last7Days) {
            groups["Previous 7 Days"].push(chat);
        } else {
            groups["Older"].push(chat);
        }
    });
    Object.values(groups).forEach(chats => {
    chats.sort((a, b) => {
        const dateA = new Date(a.updatedAt || a.createdAt || 0);
        const dateB = new Date(b.updatedAt || b.createdAt || 0);

        return dateB - dateA;
    });
});
    Object.entries(groups).forEach(([groupName, chats]) => {
        if (chats.length === 0) return;

        const heading = document.createElement("div");
        heading.className = "history-group-title";
        heading.textContent = "▼ " + groupName;
        heading.style.cursor = "pointer";
        heading.dataset.collapsed = "false";

        heading.addEventListener("click", () => {
            const isCollapsed =
                heading.dataset.collapsed === "true";

            heading.dataset.collapsed =
                isCollapsed ? "false" : "true";

            heading.textContent =
                (isCollapsed ? "▼ " : "▶ ") + groupName;

            let next = heading.nextElementSibling;

            while (
                next &&
                !next.classList.contains("history-group-title")
            ) {
                next.style.display =
                    isCollapsed ? "flex" : "none";

                next = next.nextElementSibling;
            }
        });

        list.appendChild(heading);

        chats.forEach(chat => {
            const button = document.createElement("button");
            button.className = "history-item";

            const title = document.createElement("span");
            title.textContent = chat.title || "New Chat";

            const actions = document.createElement("span");

            const pinBtn = document.createElement("span");
            pinBtn.textContent = chat.isPinned ? " 📌" : " 📍";
            pinBtn.className = "pin-chat";
            pinBtn.title = chat.isPinned ? "Unpin Chat" : "Pin Chat";

            pinBtn.addEventListener("click", event => {
                event.stopPropagation();

                chat.isPinned = !chat.isPinned;

               if (!saveLocalData("apexChats", allChats)) {
    chat.isPinned = !chat.isPinned;
    return;
}

                renderChatHistory();
            });

            const renameBtn = document.createElement("span");
            renameBtn.textContent = " ✏️";
            renameBtn.className = "rename-chat";

            renameBtn.addEventListener("click", event => {
                event.stopPropagation();
                renameChat(chat.id);
            });

            const deleteBtn = document.createElement("span");
            deleteBtn.textContent = " 🗑️";
            deleteBtn.className = "delete-chat";

            deleteBtn.addEventListener("click", event => {
                event.stopPropagation();
                deleteChat(chat.id);
            });

           
const moveBtn = document.createElement("span");
moveBtn.textContent = " 📁";
moveBtn.className = "move-chat";
moveBtn.title = "Move to Folder";

moveBtn.addEventListener("click", event => {
    event.stopPropagation();
    moveChatToFolder(chat.id);
});

actions.appendChild(pinBtn);
actions.appendChild(renameBtn);
actions.appendChild(moveBtn);
actions.appendChild(deleteBtn);


            button.appendChild(title);
            button.appendChild(actions);

            button.style.display = "flex";
            button.style.justifyContent = "space-between";
            button.style.alignItems = "center";

            button.addEventListener("click", () => {
                loadChat(chat.id);
            });

            list.appendChild(button);
        });
    });
}


document.getElementById("chat-search")?.addEventListener("input", () => {
    renderChatHistory();
});


function loadChat(id) {

    // Stop previous AI request
    if (currentController) {
        currentController.abort();
    }

    const chat = allChats.find(item => item.id === id);

    if (!chat) return;

    // Validate chat messages
    if (!Array.isArray(chat.messages)) {
        console.warn("Invalid chat messages:", chat);
        alert("यह chat सही format में नहीं है।");
        return;
    }

    currentChatId = chat.id;
chatHistory = chat.messages.filter(message =>
    message &&
    typeof message.text === "string"
);
    chatArea.innerHTML = "";

    chatHistory.forEach(message => {
        addMessage(
            message.text,
            message.role === "user" ? "user" : "ai"
        );
    });
}

function deleteChat(id) {
    const oldChats = [...allChats];

    allChats = allChats.filter(chat => chat.id !== id);

    if (!saveLocalData("apexChats", allChats)) {
        allChats = oldChats;
        return;
    }

    if (currentChatId === id) {
        newChat();
    }

    renderChatHistory();
}
function renameChat(id) {
    const chat = allChats.find(item => item.id === id);

    if (!chat) return;

    const newName = prompt("Enter new chat name:", chat.title);

    if (newName === null || !newName.trim()) return;
    
    const oldName = chat.title;

    chat.title = newName.trim();

   if (!saveLocalData("apexChats", allChats)) {
    chat.title = oldName;
    return;
}

    renderChatHistory();
}


function moveChatToFolder(chatId) {
    if (allFolders.length === 0) {
        alert("Please create a folder first!");
        return;
    }

    const folderOptions = [
        "0. Remove from Folder",
        ...allFolders.map(
            (folder, index) =>
                `${index + 1}. ${folder.name}`
        )
    ];

    const choice = prompt(
        "Choose a folder number:\n\n" +
        folderOptions.join("\n")
    );

    if (choice === null) return;

    const selectedNumber = Number(choice);

    if (
        !Number.isInteger(selectedNumber) ||
        selectedNumber < 0 ||
        selectedNumber > allFolders.length
    ) {
        alert("Invalid folder number!");
        return;
    }

    const chat = allChats.find(
        item => item.id === chatId
    );

    if (!chat) return;

    chat.folderId = selectedNumber === 0
        ? null
        : allFolders[selectedNumber - 1].id;

   if (!saveLocalData("apexChats", allChats)) {
    return;
}

    renderChatHistory();
}


function renderAIResponse(element, text) {
    const content = document.createElement("div");
    content.className = "ai-response-content";

    if (
        typeof marked !== "undefined" &&
        typeof DOMPurify !== "undefined"
    ) {
        content.innerHTML = DOMPurify.sanitize(
            marked.parse(text || "")
        );
    } else {
        content.textContent = text || "";
    }

    content.querySelectorAll("pre").forEach((pre) => {
        const wrapper = document.createElement("div");
        wrapper.className = "code-block-wrapper";

        pre.parentNode.insertBefore(wrapper, pre);
        wrapper.appendChild(pre);

        const codeElement = pre.querySelector("code");

        const languageClass = Array.from(
            codeElement?.classList || []
        ).find(cls => cls.startsWith("language-"));

        const language = languageClass
            ? languageClass.replace("language-", "").toUpperCase()
            : "CODE";

        const languageLabel = document.createElement("span");
        languageLabel.className = "code-language";
        languageLabel.textContent = language;

        wrapper.appendChild(languageLabel);

        const copyCodeBtn = document.createElement("button");
        copyCodeBtn.className = "copy-code-btn";
        copyCodeBtn.textContent = "📋 Copy Code";

        copyCodeBtn.addEventListener("click", async () => {
            const code = pre.querySelector("code") || pre;

            try {
                await navigator.clipboard.writeText(code.innerText);
                copyCodeBtn.textContent = "✓ Copied!";

                setTimeout(() => {
                    copyCodeBtn.textContent = "📋 Copy Code";
                }, 2000);
            } catch (error) {
                copyCodeBtn.textContent = "Copy Failed";
            }
        });

        wrapper.appendChild(copyCodeBtn);
        const downloadCodeBtn = document.createElement("button");
downloadCodeBtn.className = "download-code-btn";
downloadCodeBtn.textContent = "📥 Download Code";

downloadCodeBtn.addEventListener("click", () => {
    const code = pre.querySelector("code") || pre;

    const languageClass = Array.from(
        code.classList
    ).find(cls => cls.startsWith("language-"));

    const language = languageClass
        ? languageClass.replace("language-", "").toLowerCase()
        : "txt";

    const extensions = {
        javascript: "js",
        js: "js",
        python: "py",
        html: "html",
        css: "css",
        java: "java",
        json: "json",
        typescript: "ts",
        php: "php",
        sql: "sql",
        bash: "sh"
    };

    const extension = extensions[language] || "txt";

    const blob = new Blob(
        [code.innerText],
        { type: "text/plain;charset=utf-8" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `apex-ai-code.${extension}`;
   link.click();

setTimeout(() => {
    URL.revokeObjectURL(url);
}, 1000);
});

wrapper.appendChild(downloadCodeBtn);
    });

    if (typeof Prism !== "undefined") {
        content.querySelectorAll("pre code").forEach((code) => {
            Prism.highlightElement(code);
        });
    }

    element.prepend(content);
    return content;
}



// ADD MESSAGE
function addMessage(text, sender) {

    const messageElement = document.createElement("div");

    messageElement.className =
        sender === "user"
            ? "message user-message"
            : "message ai-message";

    const safeText = typeof text === "string" ? text : "";

    if (sender === "ai") {
        renderAIResponse(messageElement, safeText);
    } else {
        messageElement.textContent = safeText;
    }

    chatArea.appendChild(messageElement);
    chatArea.scrollTop = chatArea.scrollHeight;

    return messageElement;
}

// SEND MESSAGE
function stopGenerating() {
    if (currentController) {
        currentController.abort();
    }
}

async function sendMessage() {
    const message = userInput.value.trim();
    lastUserMessage = message;

    if (!message) return;
    if (currentController) return;

    welcome.style.display = "none";

    addMessage(message, "user");

    chatHistory.push({
        role: "user",
        text: message
    });

    saveChat();

    userInput.value = "";
    sendBtn.disabled = true;

   const controller = new AbortController();
currentController = controller;
    stopBtn.style.display = "inline-block";

    const loading = addMessage("", "ai");

    loading.classList.add("typing-indicator");
   loading.innerHTML = `
    <span></span>
    <span></span>
    <span></span>
    <p>APEX AI is thinking...</p>
`;
    try {
       const response = await fetch("https://apex-ai-27iq.onrender.com/api/chat", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
                signal: controller.signal,
            body: JSON.stringify({
    message: message,
    history: chatHistory.slice(0, -1)
})
        });

        const responseText = await response.text();
        console.log("Server Response:", responseText);

        let data;

        try {
            data = JSON.parse(responseText);
        } catch (parseError) {
            throw new Error("Server ने गलत response भेजा।");
        }

        if (!response.ok) {
            throw new Error(data.reply || "Server error");
        }

       loading.classList.remove("typing-indicator");
loading.innerHTML = "";

renderAIResponse(
    loading,
    data.reply || "No response received."
);
        const regenerateBtn = document.createElement("button");

regenerateBtn.className = "regenerate-btn";
regenerateBtn.textContent = "🔄 Regenerate";

regenerateBtn.onclick = () => {
    regenerateResponse(message, loading);
};

loading.appendChild(regenerateBtn);
const copyBtn = document.createElement("button");

copyBtn.className = "copy-btn";
copyBtn.textContent = "📋 Copy";

copyBtn.onclick = () => {
    copyResponse(data.reply, copyBtn);
};

loading.appendChild(copyBtn);
// HELPFUL BUTTON
const likeBtn = document.createElement("button");

likeBtn.className = "feedback-btn";
likeBtn.textContent = "👍 Helpful";

likeBtn.onclick = () => {
    giveFeedback(likeBtn, "Helpful");
};

loading.appendChild(likeBtn);


// NOT HELPFUL BUTTON
const dislikeBtn = document.createElement("button");

dislikeBtn.className = "feedback-btn";
dislikeBtn.textContent = "👎 Not Helpful";

dislikeBtn.onclick = () => {
    giveFeedback(dislikeBtn, "Not Helpful");
};

loading.appendChild(dislikeBtn);

        chatHistory.push({
            role: "assistant",
            text: data.reply
        });

        saveChat();

    } catch (error) {
        loading.classList.remove("typing-indicator");

        if (error.name === "AbortError") {
            loading.textContent = "Generation stopped.";
        } else {
            loading.textContent = "Error: " + error.message;
            console.error("APEX AI Error:", error);
        }

    } finally {
    if (currentController === controller) {
        currentController = null;
        sendBtn.disabled = false;
        stopBtn.style.display = "none";
        userInput.focus();
    }
}
}


// NEW CHAT

// NEW CHAT
function newChat() {

    // Stop previous AI request
    if (currentController) {
        currentController.abort();
    }

    chatArea.innerHTML = "";
    chatArea.appendChild(welcome);

    welcome.style.display = "block";

    chatHistory = [];
    currentChatId = null;

    userInput.value = "";
    userInput.focus();
}


// SUGGESTION BUTTONS
function suggestMessage(message) {
    userInput.value = message;
    sendMessage();
}




// MOBILE SIDEBAR
function toggleSidebar() {
    const sidebar = document.getElementById("sidebar");

    sidebar.classList.toggle("open");

    document.body.classList.toggle(
        "sidebar-open",
        sidebar.classList.contains("open")
    );
}

// CLOSE SIDEBAR WHEN CLICKING OUTSIDE
document.addEventListener("click", function(event) {
    const sidebar = document.getElementById("sidebar");

    if (!sidebar) return;

    const menuButton = event.target.closest(".mobile-menu");

    if (
        sidebar.classList.contains("open") &&
        !sidebar.contains(event.target) &&
        !menuButton
    ) {
        sidebar.classList.remove("open");
        document.body.classList.remove("sidebar-open");
    }
});

// CLOSE SIDEBAR WITH ESCAPE
document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        const sidebar = document.getElementById("sidebar");

        sidebar.classList.remove("open");
        document.body.classList.remove("sidebar-open");
    }
});

// LIGHT / DARK THEME
function toggleTheme() {
    document.body.classList.toggle("light-theme");

    const theme = document.body.classList.contains("light-theme")
        ? "light"
        : "dark";

    localStorage.setItem("apexTheme", theme);
}

function loadTheme() {
    const savedTheme = localStorage.getItem("apexTheme");

    if (savedTheme === "light") {
        document.body.classList.add("light-theme");
    } else {
        document.body.classList.remove("light-theme");
    }
}

// ENTER TO SEND
userInput.addEventListener("keydown", function(event) {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
});

// TEXTAREA AUTO HEIGHT
userInput.addEventListener("input", function() {
    this.style.height = "auto";
    this.style.height = Math.min(this.scrollHeight, 130) + "px";
});

console.log("APEX AI Modern UI Loaded!");
renderChatHistory();
function openSettings() {
    const currentName = localStorage.getItem("apexUserName") || "APEX User";

    const newName = prompt("Enter your name:", currentName);

    if (newName === null || !newName.trim()) return;

    localStorage.setItem("apexUserName", newName.trim());

    loadUserName();
}
function loadUserName() {
    const savedName = localStorage.getItem("apexUserName") || "APEX User";

    document.querySelector(".profile h4").textContent = savedName;
}
loadTheme();
loadUserName();

function openProfile() {
    const name = localStorage.getItem("apexUserName") || "APEX User";

    document.getElementById("profile-name").textContent = name;
    document.getElementById("profile-avatar").textContent =
        name.charAt(0).toUpperCase();

    document.getElementById("profile-modal").style.display = "flex";
}

function closeProfile() {
    document.getElementById("profile-modal").style.display = "none";
}

function changeProfileName() {
    const currentName = localStorage.getItem("apexUserName") || "APEX User";
    const newName = prompt("Enter your new name:", currentName);

    if (newName === null || !newName.trim()) return;

    localStorage.setItem("apexUserName", newName.trim());

    loadUserName();
    openProfile();
}

// OPEN SETTINGS DASHBOARD
function showSettingsPanel() {
    document.getElementById("settings-modal").style.display = "flex";
}

// CLOSE SETTINGS DASHBOARD
function closeSettings() {
    document.getElementById("settings-modal").style.display = "none";
}

// CLEAR ALL CHAT HISTORY
function clearAllChats() {
    const confirmClear = confirm(
        "Are you sure you want to delete all saved chats?"
    );

    if (!confirmClear) return;

    // Save empty chat list safely
    if (!saveLocalData("apexChats", [])) {
        return;
    }

    allChats = [];
    chatHistory = [];
    currentChatId = null;

    newChat();
    renderChatHistory();

    alert("All chat history has been cleared!");
}

async function regenerateResponse(message, answerElement) {
    if (currentController) return;

    const controller = new AbortController();
currentController = controller;

    sendBtn.disabled = true;
    stopBtn.style.display = "inline-block";

    answerElement.innerHTML = `
        <div class="typing-indicator">
            <span></span>
            <span></span>
            <span></span>
            <p>APEX AI is thinking...</p>
        </div>
    `;

    try {
        const response = await fetch("https://apex-ai-27iq.onrender.com/api/chat", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
           signal: controller.signal,
            body: JSON.stringify({
                message: message,
                history: chatHistory.slice(0, -2)
            })
        });

        const responseText = await response.text();
        let data;

        try {
            data = JSON.parse(responseText);
        } catch {
            throw new Error("Server ने invalid response भेजा।");
        }

        if (!response.ok) {
            throw new Error(data.reply || "Server error");
        }

        const reply = data.reply || "No response received.";

        if (
            chatHistory.length > 0 &&
            chatHistory[chatHistory.length - 1].role === "assistant"
        ) {
            chatHistory[chatHistory.length - 1].text = reply;
        }

        answerElement.innerHTML = "";
        renderAIResponse(answerElement, reply);

        const regenerateBtn = document.createElement("button");
        regenerateBtn.className = "regenerate-btn";
        regenerateBtn.textContent = "🔄 Regenerate";
        regenerateBtn.onclick = () =>
            regenerateResponse(message, answerElement);
        answerElement.appendChild(regenerateBtn);

        const copyBtn = document.createElement("button");
        copyBtn.className = "copy-btn";
        copyBtn.textContent = "📋 Copy";
        copyBtn.onclick = () => copyResponse(reply, copyBtn);
        answerElement.appendChild(copyBtn);

        const likeBtn = document.createElement("button");
        likeBtn.className = "feedback-btn";
        likeBtn.textContent = "👍 Helpful";
        likeBtn.onclick = () => giveFeedback(likeBtn, "Helpful");
        answerElement.appendChild(likeBtn);

        const dislikeBtn = document.createElement("button");
        dislikeBtn.className = "feedback-btn";
        dislikeBtn.textContent = "👎 Not Helpful";
        dislikeBtn.onclick = () => giveFeedback(dislikeBtn, "Not Helpful");
        answerElement.appendChild(dislikeBtn);

        saveChat();

    } catch (error) {
        answerElement.textContent =
            error.name === "AbortError"
                ? "Generation stopped."
                : "Error: " + error.message;

        console.error("Regenerate Error:", error);

    } finally {
    if (currentController === controller) {
        currentController = null;
        sendBtn.disabled = false;
        stopBtn.style.display = "none";
        userInput.focus();
    }
}
}


// COPY RESPONSE FUNCTION

async function copyResponse(text, button) {
    try {
        await navigator.clipboard.writeText(text);

        button.textContent = "✓ Copied!";

        setTimeout(() => {
            button.textContent = "📋 Copy";
        }, 2000);

    } catch (error) {
        button.textContent = "Copy failed";
        console.error("Copy Error:", error);
    }
}
function giveFeedback(button, feedback) {
    const parent = button.parentElement;

    const buttons = parent.querySelectorAll(".feedback-btn");

    buttons.forEach(btn => {
        btn.classList.remove("selected");
    });

    button.classList.add("selected");

    localStorage.setItem(
        "apexFeedback",
        feedback
    );
}
function exportChat() {
    if (chatHistory.length === 0) {
        alert("No chat available to export!");
        return;
    }

    const chatText = chatHistory.map(message => {
        const role = message.role === "user" ? "You" : "APEX AI";
        return role + ":\n" + message.text;
    }).join("\n\n--------------------\n\n");

    const blob = new Blob([chatText], {
        type: "text/plain;charset=utf-8"
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "APEX-AI-Chat.txt";

    link.click();

    URL.revokeObjectURL(url);
}
/* =================================
   APEX AI ROBOT VOICE GREETING
================================= */

function getApexRobotGreeting() {
    const userName = localStorage.getItem("apexUserName") || "APEX User";

    return `Hello ${userName}! I am APEX AI. How can I help you today?`;
}


function speakApexGreeting() {
    if (!("speechSynthesis" in window)) {
        console.log("Speech is not supported.");
        return;
    }

    const greeting = getApexRobotGreeting();
    const mouth = document.getElementById("robot-mouth");

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(greeting);

    speech.lang = "en-US";
    speech.rate = 0.95;
    speech.pitch = 1.1;
    speech.volume = 1;

    speech.onstart = function () {
        if (mouth) {
            mouth.classList.add("talking");
        }
    };

    speech.onend = function () {
        if (mouth) {
            mouth.classList.remove("talking");
        }
    };

    speech.onerror = function () {
        if (mouth) {
            mouth.classList.remove("talking");
        }
    };

    window.speechSynthesis.speak(speech);
}



function initializeApexRobot() {
    const greetingText = document.getElementById("robot-greeting-text");
    const greetingBubble = document.getElementById("robot-greeting");

    if (!greetingText || !greetingBubble) return;

    const greeting = getApexRobotGreeting();

    greetingText.textContent = "";
    greetingBubble.style.cursor = "pointer";
    greetingBubble.title = "Click to hear APEX AI";

    let index = 0;

    function typeGreeting() {
        if (index < greeting.length) {
            greetingText.textContent += greeting.charAt(index);
            index++;
            setTimeout(typeGreeting, 45);
        }
    }

   typeGreeting();

greetingBubble.addEventListener("click", speakApexGreeting);

const greetingDuration = greeting.length * 45;

if (!sessionStorage.getItem("apexGreetingPlayed")) {
    setTimeout(() => {
        speakApexGreeting();
        sessionStorage.setItem("apexGreetingPlayed", "true");
    }, greetingDuration + 500);
}
}


initializeApexRobot();
// APEX AI MULTI-LANGUAGE SYSTEM

const apexLanguages = {
    en: {
        newChat: "New Chat",
        recentChats: "Recent Chats",
        search: "Search your chats...",
        folders: "📁 My Folders",
        dashboard: "⌂ Dashboard",
        assistant: "✦ AI Assistant",
        history: "◷ Chat History",
        settings: "⚙ Settings",
        online: "AI Assistant Online",
        welcome: "Welcome to APEX AI",
        subtitle: "Your intelligent AI assistant. Ask anything and explore new possibilities.",
        input: "Message APEX AI...",
        export: "📥 Export Chat",
        disclaimer: "APEX AI can make mistakes. Verify important information."
    },

    hi: {
        newChat: "नई चैट",
        recentChats: "हाल की चैट",
        search: "अपनी चैट खोजें...",
        folders: "📁 मेरे फोल्डर",
        dashboard: "⌂ डैशबोर्ड",
        assistant: "✦ AI सहायक",
        history: "◷ चैट इतिहास",
        settings: "⚙ सेटिंग्स",
        online: "AI सहायक ऑनलाइन है",
        welcome: "APEX AI में आपका स्वागत है",
        subtitle: "आपका बुद्धिमान AI सहायक। कुछ भी पूछें और नई संभावनाएँ खोजें।",
        input: "APEX AI को संदेश भेजें...",
        export: "📥 चैट डाउनलोड करें",
        disclaimer: "APEX AI से गलतियाँ हो सकती हैं। महत्वपूर्ण जानकारी जाँचें।"
    },

    bn: {
        newChat: "নতুন চ্যাট",
        recentChats: "সাম্প্রতিক চ্যাট",
        search: "চ্যাট খুঁজুন...",
        folders: "📁 আমার ফোল্ডার",
        dashboard: "⌂ ড্যাশবোর্ড",
        assistant: "✦ AI সহায়ক",
        history: "◷ চ্যাট ইতিহাস",
        settings: "⚙ সেটিংস",
        online: "AI সহায়ক অনলাইন",
        welcome: "APEX AI-তে স্বাগতম",
        subtitle: "আপনার বুদ্ধিমান AI সহায়ক। যেকোনো কিছু জিজ্ঞাসা করুন।",
        input: "APEX AI-কে বার্তা পাঠান...",
        export: "📥 চ্যাট এক্সপোর্ট করুন",
        disclaimer: "APEX AI ভুল করতে পারে। গুরুত্বপূর্ণ তথ্য যাচাই করুন।"
    },

    mr: {
        newChat: "नवीन चॅट",
        recentChats: "अलीकडील चॅट",
        search: "चॅट शोधा...",
        folders: "📁 माझे फोल्डर्स",
        dashboard: "⌂ डॅशबोर्ड",
        assistant: "✦ AI सहाय्यक",
        history: "◷ चॅट इतिहास",
        settings: "⚙ सेटिंग्ज",
        online: "AI सहाय्यक ऑनलाइन",
        welcome: "APEX AI मध्ये आपले स्वागत आहे",
        subtitle: "तुमचा बुद्धिमान AI सहाय्यक. काहीही विचारा.",
        input: "APEX AI ला संदेश पाठवा...",
        export: "📥 चॅट एक्सपोर्ट करा",
        disclaimer: "APEX AI कडून चुका होऊ शकतात. महत्त्वाची माहिती तपासा."
    },

    ta: {
        newChat: "புதிய அரட்டை",
        recentChats: "சமீபத்திய அரட்டைகள்",
        search: "அரட்டைகளைத் தேடுங்கள்...",
        folders: "📁 எனது கோப்புறைகள்",
        dashboard: "⌂ டாஷ்போர்டு",
        assistant: "✦ AI உதவியாளர்",
        history: "◷ அரட்டை வரலாறு",
        settings: "⚙ அமைப்புகள்",
        online: "AI உதவியாளர் ஆன்லைனில்",
        welcome: "APEX AI-க்கு வரவேற்கிறோம்",
        subtitle: "உங்கள் புத்திசாலி AI உதவியாளர். எதையும் கேளுங்கள்.",
        input: "APEX AI-க்கு செய்தி அனுப்புங்கள்...",
        export: "📥 அரட்டையை ஏற்றுமதி செய்",
        disclaimer: "APEX AI தவறு செய்யலாம். முக்கியமான தகவல்களைச் சரிபார்க்கவும்."
    },

    te: {
        newChat: "కొత్త చాట్",
        recentChats: "ఇటీవలి చాట్‌లు",
        search: "చాట్‌లను వెతకండి...",
        folders: "📁 నా ఫోల్డర్‌లు",
        dashboard: "⌂ డాష్‌బోర్డ్",
        assistant: "✦ AI సహాయకుడు",
        history: "◷ చాట్ చరిత్ర",
        settings: "⚙ సెట్టింగ్‌లు",
        online: "AI సహాయకుడు ఆన్‌లైన్‌లో ఉన్నారు",
        welcome: "APEX AIకి స్వాగతం",
        subtitle: "మీ తెలివైన AI సహాయకుడు. ఏదైనా అడగండి.",
        input: "APEX AIకి సందేశం పంపండి...",
        export: "📥 చాట్ ఎగుమతి చేయండి",
        disclaimer: "APEX AI తప్పులు చేయవచ్చు. ముఖ్యమైన సమాచారాన్ని తనిఖీ చేయండి."
    }
};


// CHANGE LANGUAGE
function changeLanguage(language) {
    const translations = apexLanguages[language];

    if (!translations) return;

    localStorage.setItem("apexLanguage", language);

    const setText = (selector, value) => {
        const element = document.querySelector(selector);
        if (element) element.textContent = value;
    };

    const setPlaceholder = (selector, value) => {
        const element = document.querySelector(selector);
        if (element) element.placeholder = value;
    };

    setText(".new-chat", "＋ " + translations.newChat);
    setText(".history-section h3", translations.recentChats);
    setPlaceholder("#chat-search", translations.search);
    setText(".folders-header h3", translations.folders);

    const menuLinks = document.querySelectorAll(".sidebar .menu a");

    const menuTexts = [
        translations.dashboard,
        translations.assistant,
        translations.history,
        translations.settings
    ];

    menuLinks.forEach((link, index) => {
        if (menuTexts[index]) link.textContent = menuTexts[index];
    });

    setText(".topbar-status span:last-child", translations.online);
    setText("#welcome h1", translations.welcome);
    setText("#welcome > p", translations.subtitle);
    setPlaceholder("#user-input", translations.input);
    setText(".export-btn", translations.export);
    setText(".disclaimer", translations.disclaimer);

    const selector = document.getElementById("language-select");

    if (selector) {
        selector.value = language;
    }
}


// LOAD SAVED LANGUAGE
document.addEventListener("DOMContentLoaded", () => {
    const savedLanguage = localStorage.getItem("apexLanguage") || "en";

    changeLanguage(savedLanguage);
});