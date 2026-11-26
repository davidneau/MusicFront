<template>
    <header class="ms-header">
        <div class="ms-header__top">
            <router-link v-if="userStore.userConnected" to="/home" class="ms-wordmark">music<span>stream</span></router-link>
            <span v-else class="ms-wordmark">music<span>stream</span></span>

            <form v-if="userStore.userConnected" class="ms-search" role="search" @submit.prevent="searching()">
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M21 21l-5-5" /></svg>
                <input type="search" id="search" ref="searchInput" placeholder="rechercher un titre, un artiste" aria-label="Rechercher un titre ou un artiste">
            </form>
        </div>

        <!-- Navigation « pivot » : les ids Menu1..Menu3 servent à la navigation au clavier (store tv) -->
        <nav v-if="userStore.userConnected" class="ms-pivot" aria-label="Navigation principale">
            <router-link
                v-for="(item, index) in pivotItems"
                :key="item.label"
                :id="'Menu' + (index + 1)"
                :to="item.to"
                class="ms-pivot__item"
            >{{ item.label }}</router-link>
        </nav>
    </header>
</template>


<script>
import { useUserStore } from '@/stores/user'
import { useTvStore } from '@/stores/tv'

export default ({
    name: "MusicPage",
    data() {
        return {
            userStore: useUserStore(),
            tv: useTvStore(),
        }
    },
    computed: {
        pivotItems() {
            const items = [
                { label: 'accueil', to: '/home' },
                { label: 'playlists', to: '/playlist' },
                { label: 'profil', to: '/profil' },
            ]
            if (this.$route.name === 'search') items.push({ label: 'recherche', to: this.$route.fullPath })
            return items
        }
    },
    methods: {
        connectedUserBanner() {
            this.userStore.logout()
        },
        async searching() {
            let searchstr = document.getElementById('search').value
            this.$router.push('/search?search_str=' + searchstr)
            this.$router.push({
                name: 'search',
                query: {
                    'search_str': searchstr
                }
            })
        },
        // Au premier appui sur une flèche, place le focus sur la page active de la navigation
        wakeKeyboardFocus() {
            const items = [...document.querySelectorAll('.ms-pivot__item')]
            const active = items.findIndex(item => item.getAttribute('aria-current') === 'page')
            const index = active === -1 ? 0 : active
            if (!items[index]) return false
            this.tv.focusedIndex = index + 1
            this.tv.inMenu = true
            items[index].focus()
            return true
        },
        handleKey(event) {
            const arrows = ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp']
            if (arrows.includes(event.key) && document.activeElement === document.body && this.wakeKeyboardFocus()) {
                event.preventDefault()
                return
            }
            if (event.key === 'ArrowRight') {
                this.tv.right()
            }
            if (event.key === 'ArrowLeft') {
                this.tv.left()
            }
            if (event.key == "ArrowDown"){
                this.tv.down()
            }
            if (event.key == "ArrowUp"){
                this.tv.up()
            }
            if (event.key == "Enter"){
                this.tv.click()
            }
        }
    },
    watch: {
        userConnected(newVal) {
            console.log("watch", newVal)
            localStorage.setItem('userConnected', newVal.toString())
            this.userConnected = newVal.toString()
        }
    },
    mounted(){
        console.log("userconnectd", this.userStore.userConnected)
        // le focus n'est plus posé au chargement : voir wakeKeyboardFocus()
        window.addEventListener('keydown', this.handleKey)
    }
});
</script>

<style scoped>
.ms-header {
    position: relative;
    z-index: 60;
    padding: 18px var(--ms-gutter) 0;
    background: var(--ms-black);
}

.ms-header__top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--ms-space-5);
    min-height: 40px;
}

.ms-wordmark {
    flex: none;
    color: var(--ms-white);
    font-size: 17px;
    font-weight: var(--ms-fw-bold);
    letter-spacing: -0.01em;
    text-decoration: none;
}

.ms-wordmark span {
    background: var(--ms-accent-gradient);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
}

.ms-search {
    display: flex;
    align-items: center;
    gap: 10px;
    width: min(360px, 100%);
    min-width: 0;
    padding: 6px 2px;
    border-bottom: 2px solid var(--ms-line);
    transition: border-color var(--ms-dur-fast);
}

.ms-search:focus-within {
    border-bottom-color: var(--ms-orange);
}

.ms-search svg {
    flex: none;
    width: 18px;
    height: 18px;
    fill: none;
    stroke: var(--ms-text-dim);
    stroke-width: 2;
}

.ms-search input {
    flex: 1;
    min-width: 0;
    border: 0;
    background: none;
    color: var(--ms-white);
    font-size: var(--ms-fs-body);
    outline: none;
}

.ms-search input::placeholder {
    color: var(--ms-text-dim);
}

/* pivot : la page active en blanc, les autres en gris */
.ms-pivot {
    display: flex;
    gap: 32px;
    margin-top: 14px;
    padding-bottom: 14px;
    overflow-x: auto;
    white-space: nowrap;
    scrollbar-width: none;
}

.ms-pivot::-webkit-scrollbar {
    display: none;
}

.ms-pivot__item {
    color: var(--ms-text-faint);
    font-size: var(--ms-fs-pivot);
    font-weight: var(--ms-fw-bold);
    letter-spacing: -0.035em;
    line-height: 1.1;
    text-decoration: none;
    transition: color var(--ms-dur);
}

.ms-pivot__item:hover {
    color: rgba(255, 255, 255, 0.75);
}

.ms-pivot__item[aria-current="page"] {
    color: var(--ms-white);
}

@media (max-width: 900px) {
    .ms-header {
        padding-top: 14px;
    }

    .ms-pivot {
        gap: 22px;
        margin-top: 10px;
        padding-bottom: 10px;
    }

    .ms-pivot__item {
        font-size: 40px;
    }
}
</style>
