// Массив с жанрами книг для случайного выбора
export const SUBJECTS = [
    'fiction', 'science', 'history', 'fantasy', 'mystery',
    'romance', 'biography', 'philosophy', 'poetry', 'drama'
];

/**
 * Функция для получения случайного элемента из массива
 * @param {Array} arr - массив, из которого нужно выбрать случайный элемент
 * @returns {*} случайный элемент массива
 */
function randomItem(arr) {
    // Math.random() генерирует число от 0 до 1
    // Умножаем на длину массива, чтобы получить число в диапазоне индексов
    // Math.floor округляет вниз до целого числа - это и будет индекс
    return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Асинхронная функция для генерации списка книг через Open Library API
 * @param {number} count - количество книг для генерации (по умолчанию 10)
 * @returns {Promise<Array>} массив объектов книг
 */
export async function generateBooks(count = 10) {
    // Пытаемся получить книги до 5 раз, если что-то пойдет не так
    for (let attempt = 0; attempt < 5; attempt++) {
        try {
            // Выбираем случайный жанр из списка
            const subject = randomItem(SUBJECTS);
            
            // Формируем URL для запроса к Open Library API
            // limit=50 запрашиваем до 50 книг за раз
            const url = `https://openlibrary.org/subjects/${subject}.json?limit=50`;
            
            // Отправляем запрос к API
            const response = await fetch(url);
            
            // Проверяем, успешен ли запрос
            if (!response.ok) {
                console.log(`Попытка ${attempt + 1}: не удалось загрузить книги для жанра ${subject}`);
                continue; // Переходим к следующей попытке
            }
            
            // Преобразуем ответ в JSON
            const data = await response.json();
            
            // Проверяем, есть ли книги в ответе
            if (!data.works || !Array.isArray(data.works)) {
                continue;
            }
            
            // Фильтруем книги: оставляем только те, у которых есть название и хотя бы один автор
            // Берем первые count книг и преобразуем их в нужный формат
            const books = data.works
                .filter(book => book.title && book.authors && book.authors.length > 0)
                .slice(0, count)
                .map(book => ({
                    // Генерируем уникальный ID для каждой книги
                    id: crypto.randomUUID(),
                    title: book.title,
                    // Объединяем всех авторов через запятую
                    author: book.authors.map(a => a.name).join(', '),
                    // Используем выбранный ранее жанр
                    genre: subject,
                    // Год первого издания или null, если нет данных
                    year: book.first_publish_year || null,
                    // Генерируем случайный рейтинг от 3 до 5 с одним знаком после запятой
                    rating: Math.round((3 + Math.random() * 2) * 10) / 10
                }));
            
            // Если книги успешно получены, возвращаем их
            if (books.length > 0) {
                return books;
            }
            
        } catch (error) {
            console.error(`Ошибка в попытке ${attempt + 1}:`, error);
        }
    }
    
    // Если после всех попыток не удалось получить книги
    throw new Error('Не удалось сгенерировать книги после 5 попыток');
}