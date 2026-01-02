// Браузерна версія Web3 Token Sender
// Використовує ethers.js v5 через CDN

let provider = null;
let wallet = null;
let currentNetwork = 'mainnet'; // Зберігаємо поточну мережу

// Функція ініціалізації (викликається після завантаження ethers.js)
function initializeApp() {
    // Перевірка наявності ethers
    if (typeof ethers === 'undefined') {
        console.error('ethers.js не завантажено');
        const statusDiv = document.getElementById('status');
        if (statusDiv) {
            statusDiv.className = 'status error';
            statusDiv.textContent = '❌ Помилка: ethers.js не завантажено. Перевірте підключення до інтернету або спробуйте оновити сторінку.';
            statusDiv.classList.remove('hidden');
        }
        return;
    }

    console.log('✅ ethers.js завантажено, версія:', ethers.version || 'невідома');

    const form = document.getElementById('sendForm');
    const networkSelect = document.getElementById('network');
    const rpcInput = document.getElementById('rpcUrl');

    if (!form || !networkSelect) {
        console.error('Не вдалося знайти елементи форми');
        return;
    }

    // Обробка зміни мережі
    networkSelect.addEventListener('change', (e) => {
        if (e.target.value === 'custom') {
            rpcInput.style.display = 'block';
            rpcInput.required = true;
        } else {
            rpcInput.style.display = 'none';
            rpcInput.required = false;
        }
    });

    // Обробка відправки форми
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        await handleSendTransaction();
    });

    // Приховуємо RPC поле за замовчуванням
    if (rpcInput) {
        rpcInput.style.display = 'none';
    }
}

// Ініціалізація при завантаженні сторінки
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        // Чекаємо трохи, щоб ethers.js встиг завантажитися
        setTimeout(initializeApp, 100);
    });
} else {
    // Якщо DOM вже завантажений, чекаємо на ethers.js
    setTimeout(initializeApp, 100);
}

// Функція для перемикання видимості пароля
function togglePassword(inputId) {
    const input = document.getElementById(inputId);
    input.type = input.type === 'password' ? 'text' : 'password';
}

// Тестові ключі та адреси (ТІЛЬКИ для тестових мереж!)
const TEST_KEYS = {
    1: {
        privateKey: '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80',
        address: '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266'
    },
    2: {
        privateKey: '0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d',
        address: '0x70997970C51812dc3A010C7d01b50e0d17dc79C8'
    },
    3: {
        privateKey: '0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a',
        address: '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC'
    }
};

const TEST_RECIPIENTS = [
    '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0',
    '0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65',
    '0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc'
];

// Функція для заповнення форми тестовими даними
function fillTestData(keyNumber) {
    if (keyNumber === 'quick') {
        // Швидке тестування з першим ключем
        fillTestData(1);
        document.getElementById('amount').value = '0.001';
        document.getElementById('recipient').value = TEST_RECIPIENTS[0];
        document.getElementById('network').value = 'sepolia';
        showStatus('✅ Форма заповнена тестовими даними для швидкого тестування', 'success');
        return;
    }

    const testKey = TEST_KEYS[keyNumber];
    if (!testKey) {
        showError('Невірний номер тестового ключа');
        return;
    }

    // Заповнюємо форму
    document.getElementById('privateKey').value = testKey.privateKey;
    document.getElementById('amount').value = '0.001';
    
    // Використовуємо інший ключ як одержувача (якщо можливо)
    const recipientIndex = (keyNumber % TEST_RECIPIENTS.length);
    document.getElementById('recipient').value = TEST_RECIPIENTS[recipientIndex];
    
    // Встановлюємо тестову мережу
    document.getElementById('network').value = 'sepolia';
    
    // Приховуємо RPC поле
    document.getElementById('rpcUrl').style.display = 'none';
    
    showStatus(`✅ Форма заповнена тестовими даними (ключ #${keyNumber})`, 'success');
    
    // Прокручуємо до форми
    document.getElementById('sendForm').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// Функція для заповнення тільки адреси одержувача
function fillRecipient(address) {
    document.getElementById('recipient').value = address;
    showStatus('✅ Адреса одержувача заповнена', 'success');
}

// Функція для очищення форми
function clearForm() {
    document.getElementById('privateKey').value = '';
    document.getElementById('amount').value = '';
    document.getElementById('recipient').value = '';
    document.getElementById('rpcUrl').value = '';
    document.getElementById('network').value = 'mainnet';
    document.getElementById('rpcUrl').style.display = 'none';
    clearStatus();
    clearResult();
    showStatus('🗑️ Форма очищена', 'info');
}

// Отримання RPC URL на основі вибраної мережі
function getRpcUrl() {
    const network = document.getElementById('network').value;
    const customRpc = document.getElementById('rpcUrl').value.trim();

    if (network === 'custom' && customRpc) {
        return customRpc;
    }

    // Використовуємо надійні RPC провайдери з підтримкою CORS
    // Використовуємо публічні RPC з підтримкою CORS
    const rpcUrls = {
        mainnet: 'https://eth.llamarpc.com',
        sepolia: 'https://ethereum-sepolia-rpc.publicnode.com', // PublicNode підтримує CORS
        goerli: 'https://ethereum-goerli-rpc.publicnode.com'
    };

    return rpcUrls[network] || rpcUrls.mainnet;
}

// Функція для отримання резервного RPC URL
function getFallbackRpcUrl(network) {
    const fallbackUrls = {
        mainnet: [
            'https://eth.llamarpc.com',
            'https://rpc.ankr.com/eth',
            'https://ethereum.publicnode.com'
        ],
        sepolia: [
            'https://ethereum-sepolia-rpc.publicnode.com', // PublicNode - підтримує CORS
            'https://sepolia.infura.io/v3/9aa3d95b3bc440fa88ea12eaa4456161', // Публічний Infura key
            'https://rpc.sepolia.org',
            'https://sepolia.gateway.tenderly.co'
        ],
        goerli: [
            'https://goerli.infura.io/v3/9aa3d95b3bc440fa88ea12eaa4456161',
            'https://rpc.ankr.com/eth_goerli',
            'https://ethereum-goerli-rpc.publicnode.com'
        ]
    };

    return fallbackUrls[network] || fallbackUrls.mainnet;
}

// Головна функція для відправки транзакції
async function handleSendTransaction() {
    // Перевірка наявності ethers
    if (typeof ethers === 'undefined') {
        showError('❌ Помилка: ethers.js не завантажено. Будь ласка, оновіть сторінку та перевірте підключення до інтернету.');
        return;
    }

    const privateKey = document.getElementById('privateKey').value.trim();
    const amount = document.getElementById('amount').value.trim();
    const recipientAddress = document.getElementById('recipient').value.trim();
    const rpcUrl = getRpcUrl();

    // Очищення попередніх результатів
    clearStatus();
    clearResult();

    // Валідація
    if (!privateKey || !amount || !recipientAddress) {
        showError('Будь ласка, заповніть всі обов\'язкові поля');
        return;
    }

    // Нормалізація приватного ключа
    let normalizedPrivateKey = privateKey;
    if (!privateKey.startsWith('0x')) {
        normalizedPrivateKey = '0x' + privateKey;
    }

    // Перевірка формату адреси
    if (!ethers.utils.isAddress(recipientAddress)) {
        // Детальна перевірка адреси
        let errorMsg = 'Невірний формат адреси одержувача';
        
        // Перевірка довжини
        if (recipientAddress.length !== 42) {
            errorMsg += ` (неправильна довжина: ${recipientAddress.length} символів, очікується 42)`;
        }
        
        // Перевірка префіксу
        if (!recipientAddress.startsWith('0x')) {
            errorMsg += ' (адреса повинна починатися з 0x)';
        }
        
        // Перевірка hex символів
        const hexPattern = /^0x[0-9a-fA-F]{40}$/;
        if (!hexPattern.test(recipientAddress)) {
            errorMsg += ' (адреса містить невалідні символи, дозволені тільки 0-9, a-f, A-F)';
        }
        
        showError(errorMsg);
        return;
    }

    try {
        showStatus('🔗 Підключення до мережі...', 'info');

        // Створення провайдера з fallback механізмом
        const networkName = document.getElementById('network').value;
        let provider = null;
        let connected = false;
        const fallbackUrls = getFallbackRpcUrl(networkName);

        // Спробуємо підключитися до різних RPC провайдерів
        for (let i = 0; i < fallbackUrls.length; i++) {
            try {
                showStatus(`🔗 Спроба підключення до RPC ${i + 1}/${fallbackUrls.length}...`, 'info');
                provider = new ethers.providers.JsonRpcProvider(fallbackUrls[i]);
                
                // Перевірка підключення з таймаутом
                const network = await Promise.race([
                    provider.getNetwork(),
                    new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 10000))
                ]);
                
                currentNetwork = network.name;
                showStatus(`✅ Підключено до мережі: ${network.name} (Chain ID: ${network.chainId})`, 'success');
                connected = true;
                break;
            } catch (error) {
                console.warn(`RPC ${i + 1} не працює:`, fallbackUrls[i], error.message);
                if (i === fallbackUrls.length - 1) {
                    // Останній RPC не спрацював
                    throw new Error(`Не вдалося підключитися до жодного RPC провайдера. Можливі причини: CORS помилка, мережа недоступна, або перевищено таймаут.`);
                }
            }
        }

        if (!connected || !provider) {
            throw new Error('Не вдалося створити підключення до мережі');
        }

        // Створення wallet
        showStatus('🔐 Створення wallet...', 'info');
        wallet = new ethers.Wallet(normalizedPrivateKey, provider);
        const senderAddress = wallet.address;

        showStatus(`📤 Відправник: ${senderAddress}`, 'info');
        showStatus(`📥 Одержувач: ${recipientAddress}`, 'info');
        showStatus(`💰 Сума: ${amount} ETH`, 'info');

        // Перевірка балансу
        showStatus('💵 Перевірка балансу...', 'info');
        const balance = await provider.getBalance(senderAddress);
        const balanceInEth = ethers.utils.formatEther(balance);
        showStatus(`💵 Баланс відправника: ${parseFloat(balanceInEth).toFixed(6)} ETH`, 'info');

        // Конвертація суми в Wei
        const amountInWei = ethers.utils.parseEther(amount);

        // Перевірка достатності коштів
        if (balance.lt(amountInWei)) {
            const networkName = document.getElementById('network').value;
            let faucetInfo = '';
            
            if (networkName === 'sepolia' || networkName === 'goerli') {
                faucetInfo = '\n\n💡 Отримайте тестові ETH на faucet:\n';
                if (networkName === 'sepolia') {
                    faucetInfo += '   • Infura: https://www.infura.io/faucet/sepolia (потрібна реєстрація)\n';
                    faucetInfo += '   • Chainlink: https://faucet.chain.link/sepolia (потрібна реєстрація)\n';
                    faucetInfo += '   • Sepolia.dev: https://staging-faucet.sepolia.dev/ (офіційний)';
                } else {
                    faucetInfo += '   • GoerliFaucet: https://goerlifaucet.com/\n';
                    faucetInfo += '   • QuickNode: https://faucet.quicknode.com/ethereum/goerli';
                }
            }
            
            const error = new Error(`Недостатньо коштів. Баланс: ${parseFloat(balanceInEth).toFixed(6)} ETH, Потрібно: ${amount} ETH${faucetInfo}`);
            error.isInsufficientFunds = true;
            error.network = networkName;
            error.balance = balanceInEth;
            error.required = amount;
            throw error;
        }

        // Отримання ціни газу
        showStatus('⛽ Отримання ціни газу...', 'info');
        const feeData = await provider.getFeeData();
        const gasPriceGwei = ethers.utils.formatUnits(feeData.gasPrice, 'gwei');
        showStatus(`⛽ Ціна газу: ${parseFloat(gasPriceGwei).toFixed(2)} Gwei`, 'info');

        // Створення транзакції
        const transaction = {
            to: recipientAddress,
            value: amountInWei,
            gasLimit: 21000
        };

        // Відправка транзакції
        showStatus('📝 Відправка транзакції...', 'info');
        const sendBtn = document.getElementById('sendBtn');
        sendBtn.disabled = true;
        sendBtn.textContent = '⏳ Відправка...';

        const txResponse = await wallet.sendTransaction(transaction);
        const txHash = txResponse.hash;

        showStatus(`⏳ Транзакція відправлена! Очікування підтвердження...`, 'info');
        showResult(txHash, 'pending');

        // Очікування підтвердження
        showStatus('⏳ Очікування підтвердження транзакції...', 'info');
        const receipt = await txResponse.wait();

        if (receipt.status === 1) {
            showStatus('✅ Транзакція успішно підтверджена!', 'success');
            showResult(txHash, 'confirmed', receipt);
        } else {
            throw new Error('Транзакція не була підтверджена');
        }

    } catch (error) {
        console.error('Помилка:', error);
        handleError(error);
    } finally {
        const sendBtn = document.getElementById('sendBtn');
        sendBtn.disabled = false;
        sendBtn.textContent = '📤 Відправити транзакцію';
    }
}

// Функція для відображення статусу
function showStatus(message, type = 'info') {
    const statusDiv = document.getElementById('status');
    statusDiv.className = `status ${type}`;
    statusDiv.textContent = message;
    statusDiv.classList.remove('hidden');

    // Додавання до історії транзакції
    const infoDiv = document.getElementById('transactionInfo');
    const p = document.createElement('p');
    p.textContent = message;
    p.className = type;
    infoDiv.appendChild(p);
    infoDiv.scrollTop = infoDiv.scrollHeight;
}

// Функція для відображення результату
function showResult(txHash, status, receipt = null) {
    const resultDiv = document.getElementById('result');
    resultDiv.classList.remove('hidden');

    let html = `
        <div class="result-header">
            <h3>${status === 'confirmed' ? '✅ Успіх!' : '⏳ Очікування...'}</h3>
        </div>
        <div class="result-content">
            <div class="tx-hash">
                <strong>🔗 Transaction Hash:</strong>
                <code class="hash">${txHash}</code>
                <button onclick="copyToClipboard('${txHash}')" class="copy-btn">📋 Копіювати</button>
            </div>
    `;

    if (receipt) {
        html += `
            <div class="tx-details">
                <p><strong>📊 Блок:</strong> ${receipt.blockNumber}</p>
                <p><strong>⛽ Використано газу:</strong> ${receipt.gasUsed.toString()}</p>
                <p><strong>💰 Ціна газу:</strong> ${ethers.utils.formatUnits(receipt.effectiveGasPrice, 'gwei')} Gwei</p>
            </div>
            <div class="tx-links">
                <a href="${getEtherscanUrl(txHash)}" target="_blank" class="btn-link">
                    🔍 Переглянути на Etherscan
                </a>
            </div>
        `;
    }

    html += '</div>';
    resultDiv.innerHTML = html;
}

// Функція для обробки помилок
function handleError(error) {
    let errorMessage = 'Помилка при відправці транзакції: ';

    // CORS помилки
    if (error.message.includes('CORS') || error.message.includes('cors') || 
        error.message.includes('Access-Control') || error.message.includes('fetch')) {
        errorMessage = '🌐 CORS помилка: RPC провайдер не дозволяє запити з браузера. ';
        errorMessage += 'Спробуйте використати інший RPC URL або запустіть Node.js версію.';
    }
    // Помилки підключення
    else if (error.code === 'NETWORK_ERROR' || error.message.includes('network') || 
             error.message.includes('Timeout') || error.message.includes('timeout') ||
             error.message.includes('522') || error.message.includes('503') ||
             error.message.includes('Не вдалося підключитися')) {
        errorMessage = '🌐 Помилка підключення до мережі. ';
        errorMessage += 'Можливі причини: RPC сервер недоступний, перевищено таймаут, або CORS обмеження. ';
        errorMessage += 'Спробуйте використати власний RPC URL або Node.js версію.';
    }
    // Недостатньо коштів
    else if (error.code === 'INSUFFICIENT_FUNDS' || error.message.includes('insufficient funds') || error.isInsufficientFunds) {
        errorMessage = `💸 Недостатньо коштів для виконання транзакції`;
        
        if (error.isInsufficientFunds && error.network) {
            errorMessage += `\n\n📊 Баланс: ${parseFloat(error.balance || 0).toFixed(6)} ETH`;
            errorMessage += `\n💰 Потрібно: ${error.required} ETH`;
            
            if (error.network === 'sepolia') {
                errorMessage += `\n\n💡 Отримайте тестові ETH на Sepolia Faucet (рекомендовано):`;
                errorMessage += `\n   🔗 https://www.infura.io/faucet/sepolia (⭐⭐ найнадійніший, реєстрація)`;
                errorMessage += `\n   🔗 https://faucet.chain.link/sepolia (⭐⭐ надійний, реєстрація)`;
                errorMessage += `\n   🔗 https://staging-faucet.sepolia.dev/ (офіційний)`;
                errorMessage += `\n\n💡 Альтернатива: Створіть новий акаунт через MetaMask для отримання тестових ETH`;
            } else if (error.network === 'goerli') {
                errorMessage += `\n\n💡 Отримайте тестові ETH на Goerli Faucet:`;
                errorMessage += `\n   🔗 https://goerlifaucet.com/`;
                errorMessage += `\n   🔗 https://faucet.quicknode.com/ethereum/goerli`;
            }
            
            errorMessage += `\n\n📝 Введіть адресу відправника: ${wallet ? wallet.address : 'N/A'}`;
        } else {
            errorMessage = '💸 Недостатньо коштів для виконання транзакції';
        }
    }
    // Невірні параметри
    else if (error.code === 'INVALID_ARGUMENT' || error.message.includes('invalid')) {
        errorMessage = '⚠️ Невірні параметри транзакції';
    }
    // Помилки приватного ключа
    else if (error.message.includes('private key') || error.message.includes('invalid private key')) {
        errorMessage = '🔑 Невірний формат приватного ключа';
    }
    // Інші помилки
    else {
        errorMessage += error.message || error.toString();
    }

    showError(errorMessage, error);
}

// Функція для відображення помилки
function showError(message, error = null) {
    showStatus(message, 'error');
    const resultDiv = document.getElementById('result');
    resultDiv.classList.remove('hidden');
    
    let html = `
        <div class="result-header error">
            <h3>❌ Помилка</h3>
        </div>
        <div class="result-content">
            <p>${message.replace(/\n/g, '<br>')}</p>
    `;
    
    // Додаємо спеціальну секцію для помилки недостатності коштів
    if (error && error.isInsufficientFunds && error.network) {
        const senderAddress = wallet ? wallet.address : 'N/A';
        html += `
            <div class="faucet-help" style="margin-top: 20px; padding: 15px; background: #e3f2fd; border-radius: 8px;">
                <h4 style="color: #1565c0; margin-bottom: 10px;">🚰 Отримайте тестові ETH:</h4>
                <p style="margin-bottom: 10px;"><strong>Ваша адреса:</strong></p>
                <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 15px;">
                    <code style="flex: 1; background: white; padding: 8px; border-radius: 4px; word-break: break-all;">${senderAddress}</code>
                    <button onclick="copyToClipboard('${senderAddress}')" class="copy-btn" style="padding: 8px 15px;">📋 Копіювати</button>
                </div>
                <div style="display: flex; flex-wrap: wrap; gap: 10px;">
        `;
        
        if (error.network === 'sepolia') {
            html += `
                    <a href="https://www.infura.io/faucet/sepolia" target="_blank" class="faucet-btn" style="padding: 10px 15px; text-decoration: none; display: inline-block;">
                        🔗 Infura (потрібна реєстрація)
                    </a>
                    <a href="https://faucet.chain.link/sepolia" target="_blank" class="faucet-btn" style="padding: 10px 15px; text-decoration: none; display: inline-block;">
                        🔗 Chainlink (потрібна реєстрація)
                    </a>
                    <a href="https://staging-faucet.sepolia.dev/" target="_blank" class="faucet-btn" style="padding: 10px 15px; text-decoration: none; display: inline-block;">
                        🔗 Sepolia.dev (офіційний)
                    </a>
            `;
        } else if (error.network === 'goerli') {
            html += `
                    <a href="https://goerlifaucet.com/" target="_blank" class="faucet-btn" style="padding: 10px 15px; text-decoration: none; display: inline-block;">
                        🔗 GoerliFaucet.com
                    </a>
                    <a href="https://faucet.quicknode.com/ethereum/goerli" target="_blank" class="faucet-btn" style="padding: 10px 15px; text-decoration: none; display: inline-block;">
                        🔗 QuickNode
                    </a>
            `;
        }
        
        html += `
                </div>
            </div>
        `;
    }
    
    html += `</div>`;
    resultDiv.innerHTML = html;
}

// Функція для очищення статусу
function clearStatus() {
    const statusDiv = document.getElementById('status');
    statusDiv.classList.add('hidden');
    statusDiv.textContent = '';
}

// Функція для очищення результату
function clearResult() {
    const resultDiv = document.getElementById('result');
    resultDiv.classList.add('hidden');
    resultDiv.innerHTML = '';
    const infoDiv = document.getElementById('transactionInfo');
    infoDiv.innerHTML = '<p>Заповніть форму та натисніть "Відправити транзакцію"</p>';
}

// Функція для отримання URL Etherscan залежно від мережі
function getEtherscanUrl(txHash) {
    const networkMap = {
        'mainnet': 'https://etherscan.io',
        'sepolia': 'https://sepolia.etherscan.io',
        'goerli': 'https://goerli.etherscan.io',
        'homestead': 'https://etherscan.io'
    };
    
    const baseUrl = networkMap[currentNetwork] || networkMap['mainnet'];
    return `${baseUrl}/tx/${txHash}`;
}

// Функція для копіювання в буфер обміну
function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        // Знаходимо кнопку через текст
        const buttons = document.querySelectorAll('.copy-btn');
        buttons.forEach(btn => {
            if (btn.textContent.includes('Копіювати')) {
                const originalText = btn.textContent;
                btn.textContent = '✅ Скопійовано!';
                setTimeout(() => {
                    btn.textContent = originalText;
                }, 2000);
            }
        });
    }).catch(err => {
        console.error('Помилка копіювання:', err);
        // Fallback для старих браузерів
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.opacity = '0';
        document.body.appendChild(textArea);
        textArea.select();
        try {
            document.execCommand('copy');
            alert('TX Hash скопійовано: ' + text);
        } catch (err) {
            console.error('Fallback копіювання не спрацювало:', err);
        }
        document.body.removeChild(textArea);
    });
}

