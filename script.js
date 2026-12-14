const API_URL = 'https://openlibrary.org/search.json?q=king+in+yellow&limit=10';
const LS_KEY = 'book_tracker_books';
const LS_MIGRATED_KEY = 'book_tracker_idb_migrated';
const DB_NAME = 'BookTrackerDB';
const DB_VERSION = 1;
const STORE_NAME = 'books';

const DEFAULT_BOOKS = [
    { id: 1, title: 'Король у жовтому', author: 'Роберт Чемберс', status: 'read', rating: 5, pages: 256, currentPage: 256 },
    { id: 2, title: 'Книга 2', author: 'Автор 2', status: 'reading', rating: 4, pages: 320, currentPage: 145 },
    { id: 3, title: 'Книга 3', author: 'Автор 3', status: 'planned', rating: 0, pages: 180, currentPage: 0 }
];

// Зберігає масив книг у localStorage
function saveToLocalStorage(items) {
    try {
        localStorage.setItem(LS_KEY, JSON.stringify(items));
    } catch (error) {
        console.error('Помилка збереження у localStorage:', error);
    }
}

// Завантажує масив книг із localStorage з обробкою помилок парсингу
function loadFromLocalStorage() {
    try {
        const raw = localStorage.getItem(LS_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch (error) {
        console.error('Помилка читання з localStorage:', error);
        return [];
    }
}

// Відкриває базу даних IndexedDB та створює сховище "books" з keyPath "id"
function openDB() {
    return new Promise((resolve, reject) => {
        if (!window.indexedDB) {
            reject(new Error('IndexedDB не підтримується вашим браузером.'));
            return;
        }

        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            }
        };

        request.onsuccess = (event) => resolve(event.target.result);
        request.onerror = (event) => reject(event.target.error || new Error('Не вдалося відкрити IndexedDB.'));
    });
}

// Додає або оновлює запис книги у сховищі IndexedDB через put
async function saveItemToDB(item) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const request = store.put(item);

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
        tx.oncomplete = () => db.close();
    });
}

const addItem = saveItemToDB;
const updateItem = saveItemToDB;

// Отримує всі записи книг зі сховища IndexedDB
async function getAllItems() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const request = store.getAll();

        request.onsuccess = () => resolve(request.result || []);
        request.onerror = () => reject(request.error);
        tx.oncomplete = () => db.close();
    });
}

// Видаляє запис книги за ідентифікатором зі сховища IndexedDB
async function deleteItem(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const request = store.delete(id);

        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
        tx.oncomplete = () => db.close();
    });
}

const BookRow = {
    props: {
        id: { type: [Number, String], required: true },
        title: { type: String, required: true },
        author: { type: String, required: true },
        status: { type: String, required: true },
        rating: { type: Number, default: 0 },
        pages: { type: Number, default: 0 },
        currentPage: { type: Number, default: 0 }
    },
    emits: ['toggle-status', 'update-progress', 'delete-book'],
    computed: {
        statusLabel() {
            if (this.status === 'read') return 'Прочитано';
            if (this.status === 'reading') return 'Читаю';
            return 'В планах';
        },
        statusClass() {
            if (this.status === 'read') return 'status-read';
            if (this.status === 'reading') return 'status-reading';
            return 'status-planned';
        },
        // Обчислює відсоток прочитаних сторінок для ширини CSS-смуги прогресу
        progressPercent() {
            if (!this.pages || this.pages <= 0) return 0;
            return Math.min(100, Math.round((this.currentPage / this.pages) * 100));
        }
    },
    template: `
        <article class="card" :class="{ unread: status !== 'read' }">
            <h3>{{ title }}</h3>
            <p>{{ author }}</p>
            <p v-if="rating > 0">Оцінка: {{ rating }} / 5</p>

            <div v-if="pages > 0" class="book-progress">
                <div class="progress-label">
                    <span>сторінка {{ currentPage }} із {{ pages }}</span>
                    <div>
                        <button
                            type="button"
                            class="page-step-btn"
                            :disabled="currentPage <= 0"
                            @click="$emit('update-progress', { id, delta: -10 })"
                        >-10</button>
                        <button
                            type="button"
                            class="page-step-btn"
                            :disabled="currentPage >= pages"
                            @click="$emit('update-progress', { id, delta: 10 })"
                        >+10</button>
                    </div>
                </div>
                <div class="progress-track">
                    <div class="progress-fill" :style="{ width: progressPercent + '%' }"></div>
                </div>
            </div>

            <div class="card-actions">
                <button
                    type="button"
                    class="status-badge"
                    :class="statusClass"
                    @click="$emit('toggle-status', id)"
                >
                    <span class="status-dot"></span>
                    {{ statusLabel }}
                </button>
                <button
                    type="button"
                    class="delete-btn"
                    title="Видалити книгу"
                    @click="$emit('delete-book', id)"
                >
                    ✕
                </button>
            </div>
        </article>
    `
};

const app = Vue.createApp({
    data() {
        return {
            books: [],
            filterStatus: 'all',
            newBook: {
                title: '',
                author: '',
                pages: 100,
                currentPage: 0,
                status: 'planned',
                rating: 0
            },
            isLoading: false,
            isError: false,
            apiStatus: ''
        };
    },
    computed: {
        filteredBooks() {
            if (this.filterStatus === 'all') {
                return this.books;
            }
            return this.books.filter(book => book.status === this.filterStatus);
        },
        finishedCount() {
            return this.books.filter(book => book.status === 'read').length;
        },
        averageRating() {
            const rated = this.books.filter(book => Number(book.rating) > 0);
            if (rated.length === 0) return '—';
            const sum = rated.reduce((acc, book) => acc + Number(book.rating), 0);
            return (sum / rated.length).toFixed(1);
        },
        totalPagesRead() {
            return this.books.reduce((sum, book) => sum + (Number(book.currentPage) || 0), 0);
        },
        totalPagesAll() {
            return this.books.reduce((sum, book) => sum + (Number(book.pages) || 0), 0);
        },
        overallProgressPercent() {
            if (this.totalPagesAll <= 0) return 0;
            return Math.min(100, Math.round((this.totalPagesRead / this.totalPagesAll) * 100));
        }
    },
    methods: {
        async syncFromDB() {
            this.books = await getAllItems();
            saveToLocalStorage(this.books);
        },
        async initStorage() {
            try {
                let dbItems = await getAllItems();

                if (dbItems.length === 0) {
                    const isMigrated = localStorage.getItem(LS_MIGRATED_KEY) === 'true';
                    const lsItems = loadFromLocalStorage();

                    if (!isMigrated && lsItems.length > 0) {
                        for (const item of lsItems) {
                            await addItem({ ...item });
                        }
                        localStorage.setItem(LS_MIGRATED_KEY, 'true');
                    } else if (!isMigrated) {
                        for (const item of DEFAULT_BOOKS) {
                            await addItem({ ...item });
                        }
                        localStorage.setItem(LS_MIGRATED_KEY, 'true');
                    }

                    dbItems = await getAllItems();
                }

                this.books = dbItems;
                saveToLocalStorage(this.books);
            } catch (error) {
                console.error('Помилка IndexedDB:', error);
                this.isError = true;
                this.apiStatus = 'Локальна база даних (IndexedDB) недоступна. Дані завантажено з резервного сховища.';
                const fallback = loadFromLocalStorage();
                this.books = fallback.length > 0 ? fallback : [...DEFAULT_BOOKS];
            }
        },
        async updateProgress({ id, delta }) {
            const current = this.books.find(item => item.id === id);
            if (!current || !current.pages) return;

            const nextPage = Math.max(0, Math.min(current.pages, (current.currentPage || 0) + delta));
            let nextStatus = current.status;
            if (nextPage === current.pages) {
                nextStatus = 'read';
            } else if (nextPage > 0 && current.status === 'planned') {
                nextStatus = 'reading';
            }

            const updatedBook = { ...current, currentPage: nextPage, status: nextStatus };

            try {
                await updateItem(updatedBook);
                await this.syncFromDB();
            } catch (error) {
                console.error('Помилка оновлення прогресу:', error);
                current.currentPage = nextPage;
                current.status = nextStatus;
                saveToLocalStorage(this.books);
            }
        },
        async toggleStatus(id) {
            const order = ['planned', 'reading', 'read'];
            const current = this.books.find(item => item.id === id);
            if (!current) return;

            const nextStatus = order[(order.indexOf(current.status) + 1) % order.length];
            const nextPage = nextStatus === 'read'
                ? (current.pages || 0)
                : (nextStatus === 'planned' ? 0 : (current.currentPage || 0));

            const updatedBook = { ...current, status: nextStatus, currentPage: nextPage };

            try {
                await updateItem(updatedBook);
                await this.syncFromDB();
            } catch (error) {
                console.error('Помилка оновлення статусу в IndexedDB:', error);
                current.status = nextStatus;
                current.currentPage = nextPage;
                saveToLocalStorage(this.books);
            }
        },
        async removeBook(id) {
            try {
                await deleteItem(id);
                await this.syncFromDB();
            } catch (error) {
                console.error('Помилка видалення з IndexedDB:', error);
                this.books = this.books.filter(book => book.id !== id);
                saveToLocalStorage(this.books);
            }
        },
        validateAuthor(event) {
            const input = event.target;
            if (input.validity.patternMismatch || /^\d+$/.test(input.value.trim())) {
                input.setCustomValidity('Ім’я автора не може містити цифри.');
            } else {
                input.setCustomValidity('');
            }
        },
        async addBook() {
            const pages = Math.max(1, Number(this.newBook.pages) || 1);
            const rawCurrent = Number(this.newBook.currentPage) || 0;
            const currentPage = this.newBook.status === 'read'
                ? pages
                : Math.min(pages, Math.max(0, rawCurrent));

            const book = {
                id: Date.now(),
                title: this.newBook.title,
                author: this.newBook.author,
                pages,
                currentPage,
                status: this.newBook.status,
                rating: Number(this.newBook.rating) || 0
            };

            try {
                await addItem(book);
                await this.syncFromDB();
            } catch (error) {
                console.error('Помилка додавання в IndexedDB:', error);
                this.books.push(book);
                saveToLocalStorage(this.books);
            }

            this.newBook = { title: '', author: '', pages: 100, currentPage: 0, status: 'planned', rating: 0 };
        },
        async loadData() {
            this.isLoading = true;
            this.isError = false;
            this.apiStatus = 'Завантаження...';

            try {
                const response = await fetch(API_URL);
                if (!response.ok) {
                    throw new Error(`Помилка HTTP: ${response.status}`);
                }

                const data = await response.json();
                if (!data.docs || data.docs.length === 0) {
                    this.isError = true;
                    this.apiStatus = 'За запитом нічого не знайдено';
                    return;
                }

                const mappedBooks = data.docs.map((doc, index) => ({
                    id: doc.key || `${Date.now()}-${index}`,
                    title: doc.title,
                    author: doc.author_name ? doc.author_name.join(', ') : 'Невідомий автор',
                    pages: Number(doc.number_of_pages_median) || 200,
                    currentPage: 0,
                    status: 'planned',
                    rating: 0
                }));

                for (const item of mappedBooks) {
                    await addItem(item);
                }

                await this.syncFromDB();
                this.apiStatus = '';
            } catch (error) {
                console.error('Не вдалося завантажити книги:', error);
                this.isError = true;
                this.apiStatus = 'Не вдалося завантажити дані. Перевірте підключення до мережі та спробуйте ще раз.';
            } finally {
                this.isLoading = false;
            }
        }
    },
    mounted() {
        this.initStorage();
    }
});

app.component('book-row', BookRow);
app.mount('#app');