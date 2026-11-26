<template>
    <div id="mainSearch">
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
        };
    },
    methods: {
        async init(){
            const params = new URLSearchParams(window.location.search);
            const search_str = params.get("search_str");
            console.log(search_str)
            let search = await searchMusic(search_str)
            console.log(search.data)
            this.search = search.data
        }
    },
    watch: {
        '$route.query.search_str': {
            handler() {
                this.init()
            },
            immediate: true
        }
    },
    async mounted() {
        this.init()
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