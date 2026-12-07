console.log('script.js підключено');

const books = [
    { title: 'Король у жовтому', pages: 256, finished: true },
    { title: 'Книга 2', pages: 320, finished: false },
    { title: 'Книга 3', pages: 180, finished: false }
];

// Підраховує суму сторінок прочитаних книг та позначає ще не прочитані книги
function processBooks(bookList) {
    let totalFinishedPages = 0;

    for (let i = 0; i < bookList.length; i++) {
        const book = bookList[i];
        if (book.finished === false) {
            console.log(`[Не прочитано] ${book.title} (${book.pages} стор.)`);
        } else {
            totalFinishedPages += book.pages;
        }
    }

    console.log(`Всього прочитано сторінок: ${totalFinishedPages}`);
    return totalFinishedPages;
}

// Обчислює середню кількість прочитаних сторінок на день
const pagesPerDay = (pages, days) => Math.round(pages / days);

const readPages = processBooks(books);
console.log(`Середня кількість сторінок на день (за 30 днів): ${pagesPerDay(readPages, 30)}`);