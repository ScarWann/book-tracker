const books = [
    { title: 'Король у жовтому', author: 'Роберт Чемберс', pages: 256, finished: true },
    { title: 'Книга 2', author: 'Автор 2', pages: 320, finished: false },
    { title: 'Книга 3', author: 'Автор 3', pages: 180, finished: false }
];

const listContainer = document.querySelector('#books-list .cards');
const booksCountEl = document.querySelector('#books-count');

document.querySelectorAll('#books-list .card').forEach(el => el.remove());

function renderBooks(bookList) {
    bookList.forEach(book => {
        const article = document.createElement('article');
        article.classList.add('card');
        article.setAttribute('data-pages', book.pages);

        if (!book.finished) {
            article.classList.add('unread');
        }

        const titleEl = document.createElement('h3');
        titleEl.textContent = book.title;

        const authorEl = document.createElement('p');
        authorEl.textContent = book.author;

        article.append(titleEl, authorEl);
        listContainer.append(article);
    });
}

renderBooks(books);

booksCountEl.textContent = `Всього книг: ${books.length}`;