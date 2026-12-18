<template>
    <div id="mainSearch" :aria-busy="loading">
        <!-- nouvelle recherche : l'ancienne liste disparaît, le loader prend sa place -->
        <div v-if="loading" class="ms-search-state" role="status">
            <span class="ms-search-state__ring" aria-hidden="true"></span>
            <p>Recherche de « {{ query }} »…</p>
        </div>
        <p v-else-if="error" class="ms-search-state ms-search-state--error" role="alert">
            La recherche n'a pas abouti. Vérifiez votre connexion puis relancez-la.
        </p>
        <p v-else-if="query && !search.length" class="ms-search-state" role="status">
            Aucun résultat pour « {{ query }} ».
        </p>
        <template v-else>
            <div class="searchResultDiv" v-for="musicS in search" :key="musicS">
                <Music
                    :title="musicS['title']"
                    :artist="musicS['artist']"
                    :album="musicS['album']"
                    :videoId="musicS['id']"
                    :id_clip="musicS['id_clip']"
                    :img="musicS['img']"
                    :btnATP=true
                    from="search"
                ></Music>
            </div>
        </template>
    </div>
</template>

<script>
import Music from '@/components/Music.vue';
import { searchMusic } from '@/api';

export default ({
    name: "SearchPage",
    props: ["userConnected", "device"],
    components: {
        Music
    },
    data() {
        return {
            search: Array(),
            query: '',
            loading: false,
            error: false,
        };
    },
    created() {
        // numéro de la dernière recherche lancée : une réponse plus ancienne est ignorée
        this.requete = 0
    },
    methods: {
        async init(){
            const search_str = (this.$route.query.search_str || '').trim()
            const requete = ++this.requete
            this.query = search_str
            this.search = []   // l'ancienne liste disparaît tout de suite
            this.error = false
            this.loading = Boolean(search_str)
            if (!search_str) return
            try {
                const reponse = await searchMusic(search_str)
                if (requete !== this.requete) return   // une recherche plus récente a été lancée entre-temps
                this.search = Array.isArray(reponse.data) ? reponse.data : []
            } catch (e) {
                if (requete !== this.requete) return
                console.error('recherche impossible', e)
                this.error = true
            } finally {
                if (requete === this.requete) this.loading = false
            }
        }
    },
    watch: {
        // appelé au montage (immediate) puis à chaque nouvelle recherche
        '$route.query.search_str': {
            handler() {
                if (this.$route.name === 'search') this.init()
            },
            immediate: true
        }
    },
    mounted() {
        document.title = 'MusicDA';
    },
    unmounted(){
        this.$emit('reduire')
    }
});
</script>

<style>

/* liste des résultats : en attendant la refonte de la page (étape 3) */
.searchResultDiv{
    width: min(720px, 100%);
}

#mainSearch {
    display: flex; /* était à « none » : la page restait vide */
    flex-direction: column;
    align-items: center;
    padding: 0 var(--ms-gutter) var(--ms-space-6);
}

/* loader, aucun résultat, erreur : à la place de la liste */
.ms-search-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--ms-space-3);
    margin: 0;
    padding: var(--ms-space-6) 0;
    color: var(--ms-text-dim);
    text-align: center;
}

.ms-search-state p {
    margin: 0;
}

.ms-search-state--error {
    color: var(--ms-white);
}

/* même anneau que .loaderLogo (theme.css) */
.ms-search-state__ring {
    box-sizing: border-box;
    width: 36px;
    height: 36px;
    border: 3px solid var(--ms-line);
    border-top-color: var(--ms-magenta);
    border-right-color: var(--ms-orange);
    border-radius: 50%;
    animation: ms-spin 0.8s linear infinite;
}

.searchOneResult {
    display: flex;
    flex-direction: row;
    align-items: center;
    width: 90%;
    margin-top: 10px;
    margin-bottom: 10px;
    border: 1px solid black;
    border-radius: 15px;
    padding: 10px;
    background-color: #00ebff;
    cursor: pointer;
}

.searchOneResult h2{
    margin-left: 10px;
}

#searchDiv{
    display: flex;
    flex-direction: row;
}</style>