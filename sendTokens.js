import { ethers } from 'ethers';
import dotenv from 'dotenv';

// Завантажуємо змінні оточення з .env файлу (якщо він існує)
dotenv.config();

/**
 * Функція для відправки токенів у Web3 мережі
 * @param {string} privateKey - Приватний ключ відправника
 * @param {string} amount - Сума переказу (в ETH або нативній валюті мережі)
 * @param {string} recipientAddress - Публічна адреса одержувача
 * @param {string} rpcUrl - URL RPC провайдера (опціонально, можна вказати в .env)
 * @returns {Promise<string>} - Transaction hash
 */
async function sendTokens(privateKey, amount, recipientAddress, rpcUrl = null) {
  try {
    // Валідація вхідних параметрів
    if (!privateKey || !amount || !recipientAddress) {
      throw new Error('Всі параметри обов\'язкові: privateKey, amount, recipientAddress');
    }

    // Перевірка формату приватного ключа
    if (!privateKey.startsWith('0x')) {
      privateKey = '0x' + privateKey;
    }

    // Перевірка формату адреси одержувача
    if (!ethers.isAddress(recipientAddress)) {
      throw new Error('Невірний формат адреси одержувача');
    }

    // Отримуємо RPC URL з .env або використовуємо переданий параметр
    const providerUrl = rpcUrl || process.env.RPC_URL || 'https://eth.llamarpc.com';
    
    console.log('🔗 Підключення до мережі...');
    const provider = new ethers.JsonRpcProvider(providerUrl);

    // Створюємо wallet з приватного ключа
    const wallet = new ethers.Wallet(privateKey, provider);
    const senderAddress = wallet.address;

    console.log(`📤 Відправник: ${senderAddress}`);
    console.log(`📥 Одержувач: ${recipientAddress}`);
    console.log(`💰 Сума: ${amount} ETH`);

    // Перевіряємо баланс відправника
    const balance = await provider.getBalance(senderAddress);
    const balanceInEth = ethers.formatEther(balance);
    console.log(`💵 Баланс відправника: ${balanceInEth} ETH`);

    // Конвертуємо суму в Wei
    const amountInWei = ethers.parseEther(amount.toString());

    // Перевіряємо, чи достатньо коштів
    if (balance < amountInWei) {
      throw new Error(`Недостатньо коштів. Баланс: ${balanceInEth} ETH, Потрібно: ${amount} ETH`);
    }

    // Отримуємо поточну ціну газу
    const feeData = await provider.getFeeData();
    console.log(`⛽ Ціна газу: ${ethers.formatUnits(feeData.gasPrice, 'gwei')} Gwei`);

    // Створюємо транзакцію
    const transaction = {
      to: recipientAddress,
      value: amountInWei,
      gasLimit: 21000, // Стандартний ліміт для простих переказів ETH
    };

    console.log('📝 Відправка транзакції...');
    
    // Відправляємо транзакцію
    const txResponse = await wallet.sendTransaction(transaction);
    console.log(`⏳ Транзакція відправлена! Очікування підтвердження...`);
    console.log(`🔗 TX Hash: ${txResponse.hash}`);

    // Очікуємо підтвердження транзакції
    const receipt = await txResponse.wait();
    
    if (receipt.status === 1) {
      console.log('✅ Транзакція успішно підтверджена!');
      console.log(`📊 Блок: ${receipt.blockNumber}`);
      console.log(`⛽ Використано газу: ${receipt.gasUsed.toString()}`);
    } else {
      throw new Error('Транзакція не була підтверджена');
    }

    return txResponse.hash;

  } catch (error) {
    console.error('❌ Помилка при відправці транзакції:');
    
    if (error.code === 'INSUFFICIENT_FUNDS') {
      console.error('💸 Недостатньо коштів для виконання транзакції');
    } else if (error.code === 'NETWORK_ERROR') {
      console.error('🌐 Помилка підключення до мережі');
    } else if (error.code === 'INVALID_ARGUMENT') {
      console.error('⚠️ Невірні параметри транзакції');
    } else if (error.message) {
      console.error(`📋 Деталі: ${error.message}`);
    } else {
      console.error(error);
    }
    
    throw error;
  }
}

// Головна функція для запуску скрипту
async function main() {
  try {
    // Отримуємо параметри з командного рядка або змінних оточення
    const privateKey = process.argv[2] || process.env.PRIVATE_KEY;
    const amount = process.argv[3] || process.env.AMOUNT;
    const recipientAddress = process.argv[4] || process.env.RECIPIENT_ADDRESS;

    if (!privateKey || !amount || !recipientAddress) {
      console.log('📖 Використання:');
      console.log('   node sendTokens.js <PRIVATE_KEY> <AMOUNT> <RECIPIENT_ADDRESS>');
      console.log('');
      console.log('📖 Або встановіть змінні оточення:');
      console.log('   PRIVATE_KEY=0x...');
      console.log('   AMOUNT=0.1');
      console.log('   RECIPIENT_ADDRESS=0x...');
      console.log('   RPC_URL=https://... (опціонально)');
      console.log('');
      console.log('💡 Приклад:');
      console.log('   node sendTokens.js 0x1234... 0.1 0x5678...');
      process.exit(1);
    }

    const txHash = await sendTokens(privateKey, amount, recipientAddress);
    console.log(`\n🎉 Успіх! Transaction Hash: ${txHash}`);
    process.exit(0);

  } catch (error) {
    console.error('\n💥 Скрипт завершився з помилкою');
    process.exit(1);
  }
}

// Запускаємо скрипт, якщо він викликаний безпосередньо
// Перевіряємо, чи скрипт запущений напряму (не імпортований)
const isMainModule = process.argv[1] && 
  (process.argv[1].endsWith('sendTokens.js') || 
   import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/')));

if (isMainModule) {
  main();
}

export { sendTokens };

