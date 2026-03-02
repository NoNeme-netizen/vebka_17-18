import { generateBooks } from './scripts/bookGenerator.js';

// === ГЛОБАЛЬНЫЕ ПЕРЕМЕННЫЕ ===
// Основной массив книг - "источник истины" (все данные хранятся здесь)
let books = [];

// Текущая сортировка (поле и направление)
let currentSort = { field: 'title', direction: 'asc' };

// === ПОЛУЧЕНИЕ ССЫЛОК НА ЭЛЕМЕНТЫ DOM ===
const tableBody = document.getElementById('table-body'); // tbody таблицы
const countEl = document.getElementById('count'); // счетчик книг
const searchInput = document.getElementById('search'); // поле поиска
const bookForm = document.getElementById('book-form'); // форма
const clearAllBtn = document.getElementById('clear-all'); // кнопка очистки

// Заголовки таблицы для сортировки
const sortHeaders = document.querySelectorAll('th[data-sort]');

/**
 * Нормализация данных книги (очистка от пробелов, преобразование типов)
 */
function normalizeBook(book) {
    return {
        title: book.title?.trim() || '',
        author: book.author?.trim() || '',
        genre: book.genre?.trim() || null,
        year: book.year ? parseInt(book.year) : null,
        rating: book.rating ? parseFloat(book.rating) : null
    };
}

/**
 * Асинхронная загрузка книг из API
 */
async function loadBooks() {
    try {
        books = await generateBooks(15);
        render();
    } catch (error) {
        console.error('Ошибка загрузки:', error);
        alert('Не удалось загрузить книги.');
    }
}

/**
 * Сортировка книг с учетом направления
 */
function sortBooks(booksArray) {
    const { field, direction } = currentSort;
    const multiplier = direction === 'asc' ? 1 : -1;

    return [...booksArray].sort((a, b) => {
        let valueA = a[field] ?? '';
        let valueB = b[field] ?? '';

        if (typeof valueA === 'number' && typeof valueB === 'number') {
            return (valueA - valueB) * multiplier;
        }
        return String(valueA).toLowerCase().localeCompare(String(valueB).toLowerCase()) * multiplier;
    });
}

/**
 * Отрисовка таблицы с учетом поиска и сортировки
 */
function render() {
    // Очищаем таблицу
    tableBody.innerHTML = '';
    
    // Фильтрация по поиску
    const searchTerm = searchInput.value.toLowerCase().trim();
    let filtered = books.filter(book => {
        const titleMatch = book.title?.toLowerCase().includes(searchTerm) || false;
        const authorMatch = book.author?.toLowerCase().includes(searchTerm) || false;
        return titleMatch || authorMatch;
    });

    // Сортировка
    filtered = sortBooks(filtered);
    
    // Заполняем таблицу
    filtered.forEach(book => {
        const tr = document.createElement('tr');
        tr.dataset.id = book.id; // сохраняем ID в data-атрибут
        
        tr.innerHTML = `
            <td>${escapeHtml(book.title || '')}</td>
            <td>${escapeHtml(book.author || '')}</td>
            <td>${escapeHtml(book.genre || '')}</td>
            <td>${book.year ? escapeHtml(book.year.toString()) : ''}</td>
            <td>${book.rating ? escapeHtml(book.rating.toFixed(1)) : ''}</td>
            <td>
                <button class="edit">✏️ Редактировать</button>
                <button class="delete">🗑️ Удалить</button>
            </td>
        `;
        tableBody.appendChild(tr);
    });
    
    // Обновляем счетчик
    countEl.textContent = filtered.length;
}

/**
 * Защита от XSS (экранирование HTML-символов)
 */
function escapeHtml(text) {
    if (!text) return '';
    const map = {
        '&': '&amp;', '<': '&lt;', '>': '&gt;',
        '"': '&quot;', "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

/**
 * Заполнение формы данными книги для редактирования
 */
function fillForm(book) {
    document.getElementById('book-id').value = book.id || '';
    document.getElementById('book-title').value = book.title || '';
    document.getElementById('book-author').value = book.author || '';
    document.getElementById('book-genre').value = book.genre || '';
    document.getElementById('book-year').value = book.year || '';
    document.getElementById('book-rating').value = book.rating || '';
}

/**
 * Очистка формы
 */
function clearForm() {
    bookForm.reset();
    document.getElementById('book-id').value = '';
}

/**
 * Экспорт в JSON-файл
 */
function exportToJSON() {
    const jsonString = JSON.stringify(books, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = 'books.json';
    a.click();
    
    URL.revokeObjectURL(url);
}

// === ДЕЛЕГИРОВАНИЕ СОБЫТИЙ ===
// Один обработчик на всю таблицу (для редактирования/удаления)
tableBody.addEventListener('click', (e) => {
    const target = e.target;
    const row = target.closest('tr');
    if (!row) return;
    
    const bookId = row.dataset.id;
    
    // Удаление
    if (target.classList.contains('delete')) {
        if (confirm('Удалить книгу?')) {
            books = books.filter(book => book.id !== bookId);
            render();
        }
    }
    
    // Редактирование
    if (target.classList.contains('edit')) {
        const book = books.find(book => book.id === bookId);
        if (book) fillForm(book);
    }
});

// === ОБРАБОТЧИК ФОРМЫ (добавление/редактирование) ===
bookForm.addEventListener('submit', (e) => {
    e.preventDefault(); // отменяем перезагрузку страницы
    
    const formData = new FormData(bookForm);
    const data = Object.fromEntries(formData);
    const bookData = normalizeBook(data);
    
    if (data.id) {
        // Редактирование существующей книги
        const index = books.findIndex(book => book.id === data.id);
        if (index !== -1) {
            books[index] = { ...books[index], ...bookData };
        }
    } else {
        // Добавление новой книги
        const newBook = {
            id: crypto.randomUUID(), // генерируем уникальный ID
            ...bookData
        };
        books.push(newBook);
    }
    
    clearForm();
    render();
});

// === ПОИСК (срабатывает при вводе) ===
searchInput.addEventListener('input', () => {
    render();
});

// === СОРТИРОВКА ПО ЗАГОЛОВКАМ ===
sortHeaders.forEach(header => {
    header.addEventListener('click', () => {
        const field = header.dataset.sort;
        
        // Меняем направление сортировки
        if (currentSort.field === field) {
            currentSort.direction = currentSort.direction === 'asc' ? 'desc' : 'asc';
        } else {
            currentSort.field = field;
            currentSort.direction = 'asc';
        }
        
        // Обновляем стрелочки
        sortHeaders.forEach(h => {
            h.textContent = h.textContent.replace(/ [⬆️⬇️]$/, '');
        });
        header.textContent += currentSort.direction === 'asc' ? ' ⬆️' : ' ⬇️';
        
        render();
    });
});

// === КНОПКА ОЧИСТКИ ВСЕХ КНИГ ===
clearAllBtn.addEventListener('click', () => {
    if (books.length === 0) {
        alert('Список книг пуст');
        return;
    }
    
    if (confirm('Удалить ВСЕ книги?')) {
        if (confirm('Точно удалить?')) {
            books = [];
            clearForm();
            render();
        }
    }
});

// === КНОПКА ЭКСПОРТА ===
document.getElementById('export').addEventListener('click', exportToJSON);

// === КНОПКА ПЕРЕЗАГРУЗКИ ===
document.getElementById('reload').addEventListener('click', loadBooks);

// === СТАРТ ПРИЛОЖЕНИЯ ===
loadBooks();

console.log('Приложение запущено');