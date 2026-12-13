// Обрано Vue 3, оскільки його можна підключити через один CDN-скрипт без окремого транспайлера (Babel) та з інтуїтивним реактивним станом.

const API_URL = 'https://openlibrary.org/search.json?q=king+in+yellow&limit=10';

// Ручну функцію DOM-рендеру з практикуму 7 замінено декларативним Vue-компонентом BookRow

const BookRow = {
    props: {
        id: { type: [Number, String], required: true },
        title: { type: String, required: true },
        author: { type: String, required: true },
        pages: { type: Number, required: true },
        status: { type: String, required: true }
    },
    emits: ['toggle-status'],
    template: `
        <article class="card" :class="{ unread: status !== 'read' }" :data-pages="pages">
            <h3>{{ title }}</h3>
            <p>{{ author }}</p>
            <p v-if="pages > 0">{{ pages }} стор.</p>
            <button
                type="button"
                class="status-badge"
                :class="status === 'read' ? 'status-read' : 'status-reading'"
                @click="$emit('toggle-status', id)"
            >
                <span class="status-dot"></span>
                {{ status === 'read' ? 'Прочитано' : 'Читаю' }}
            </button>
        </article>
    `
};

const app = Vue.createApp({
    data() {
        return {
            books: [
                { id: 1, title: 'Король у жовтому', author: 'Роберт Чемберс', pages: 256, status: 'read' },
                { id: 2, title: 'Книга 2', author: 'Автор 2', pages: 320, status: 'reading' },
                { id: 3, title: 'Книга 3', author: 'Автор 3', pages: 180, status: 'reading' }
            ],
            newBook: {
                title: '',
                author: '',
                pages: '',
                status: 'reading'
            },
            isLoading: false,
            isError: false,
            apiStatus: ''
        };
    },
    computed: {
        finishedCount() {
            return this.books.filter(book => book.status === 'read').length;
        },
        averagePagesPerDay() {
            const totalReadPages = this.books
                .filter(book => book.status === 'read')
                .reduce((sum, book) => sum + (Number(book.pages) || 0), 0);
            return Math.round(totalReadPages / 30);
        }
    },
    methods: {
        toggleStatus(id) {
            const book = this.books.find(item => item.id === id);
            if (book) {
                book.status = book.status === 'read' ? 'reading' : 'read';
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
        addBook() {
            this.books.push({
                id: Date.now(),
                title: this.newBook.title,
                author: this.newBook.author,
                pages: Number(this.newBook.pages),
                status: this.newBook.status
            });
            this.newBook = { title: '', author: '', pages: '', status: 'reading' };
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
                    this.books = [];
                    this.isError = true;
                    this.apiStatus = 'За запитом нічого не знайдено';
                    return;
                }

                this.books = data.docs.map((doc, index) => ({
                    id: doc.key || `${Date.now()}-${index}`,
                    title: doc.title,
                    author: doc.author_name ? doc.author_name.join(', ') : 'Невідомий автор',
                    pages: Number(doc.number_of_pages_median) || 0,
                    status: 'reading'
                }));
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
        this.loadData();
    }
});

app.component('book-row', BookRow);
app.mount('#app');