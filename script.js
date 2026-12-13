const books = [
    { title: 'Король у жовтому', author: 'Роберт Чемберс', pages: 256, finished: true },
    { title: 'Книга 2', author: 'Автор 2', pages: 320, finished: false },
    { title: 'Книга 3', author: 'Автор 3', pages: 180, finished: false }
];

const API_URL = 'https://openlibrary.org/search.json?q=atlas+shrugged&limit=10';

const reloadBtn = document.querySelector('#reload-books-btn');
const apiStatusEl = document.querySelector('#api-status');

const listContainer = document.querySelector('#books-list .cards');
const booksCountEl = document.querySelector('#books-count');
const form = document.querySelector('#add-book-form');
const authorInput = document.querySelector('#author-input');

document.querySelectorAll('#books-list .card').forEach(el => el.remove());

// Оновлює лічильник загальної кількості та прочитаних книг
function updateCounter() {
    const finishedCount = books.filter(book => book.finished).length;
    booksCountEl.textContent = `Всього книг: ${books.length} | Прочитано: ${finishedCount}`;
}

// Рендерить картки книг у контейнер та позначає непрочитані книги класом unread
function renderBooks(bookList) {
    listContainer.innerHTML = '';

    bookList.forEach((book, index) => {
        const article = document.createElement('article');
        article.classList.add('card');
        article.setAttribute('data-pages', book.pages || 0);
        article.dataset.index = index;

        if (!book.finished) {
            article.classList.add('unread');
        }

        const titleEl = document.createElement('h3');
        titleEl.textContent = book.title;

        const authorEl = document.createElement('p');
        authorEl.textContent = book.year ? `${book.author} (${book.year})` : book.author;

        const statusSelect = document.createElement('select');
        statusSelect.classList.add('card-status-select');
        statusSelect.innerHTML = `
            <option value="reading" ${!book.finished ? 'selected' : ''}>Читаю</option>
            <option value="read" ${book.finished ? 'selected' : ''}>Прочитано</option>
        `;

        article.append(titleEl, authorEl, statusSelect);
        listContainer.append(article);
    });

    updateCounter();
}

// Завантажує список книг із Open Library Search API (https://openlibrary.org/dev/docs/api/search)
async function loadData(url = API_URL) {
    reloadBtn.disabled = true;
    apiStatusEl.classList.remove('error');
    apiStatusEl.textContent = 'Завантаження...';

    try {
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Помилка HTTP: ${response.status}`);
        }

        const data = await response.json();
        console.log(data);

        if (!data.docs || data.docs.length === 0) {
            books.length = 0;
            renderBooks(books);
            apiStatusEl.classList.add('error');
            apiStatusEl.textContent = 'За запитом нічого не знайдено';
            return;
        }

        const mappedBooks = data.docs.map(doc => ({
            title: doc.title,
            author: doc.author_name ? doc.author_name.join(', ') : 'Невідомий автор',
            year: doc.first_publish_year || '',
            pages: doc.number_of_pages_median || 0,
            finished: false
        }));

        books.length = 0;
        books.push(...mappedBooks);
        renderBooks(books);
        apiStatusEl.textContent = '';
    } catch (error) {
        console.error('Не вдалося завантажити книги:', error);
        apiStatusEl.classList.add('error');
        apiStatusEl.textContent = 'Не вдалося завантажити дані. Перевірте підключення до мережі та спробуйте ще раз.';
    } finally {
        reloadBtn.disabled = false;
    }
}

reloadBtn.addEventListener('click', () => loadData());
loadData();

renderBooks(books);

authorInput.addEventListener('input', () => {
    if (authorInput.validity.patternMismatch || /^\d+$/.test(authorInput.value.trim())) {
        authorInput.setCustomValidity('Ім’я автора не може містити лише цифри або цифри взагалі.');
    } else {
        authorInput.setCustomValidity('');
    }
});

form.addEventListener('submit', (event) => {
    event.preventDefault();

    const title = form.elements.title.value.trim();
    const author = form.elements.author.value.trim();
    const pages = Number(form.elements.pages.value);
    const finished = form.elements.status.value === 'read';

    books.push({ title, author, pages, finished });
    renderBooks(books);
    form.reset();
});

listContainer.addEventListener('change', (event) => {
    if (event.target.classList.contains('card-status-select')) {
        const card = event.target.closest('.card');
        const index = Number(card.dataset.index);
        books[index].finished = event.target.value === 'read';
        renderBooks(books);
    }
});