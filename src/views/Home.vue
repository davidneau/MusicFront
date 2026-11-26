<template>
    <div class="loaderLogo" id="logoSearch"></div>
    <div id="home">
        <div id="historique">
            <h1 style="color: white;">Historique</h1>
            <div v-for="(music, index) in listMusicsHisto" :key="music" :id="'Histo' + index" class="canBeFocused" tabindex="0">
                <Music 
                    :title="music['Title']" 
                    :artist="music['Artist']"
                    :album="music?.StatMusic3?.Album"
                    :img="music?.StatMusic3?.Image"
                    :videoId="music['id_yt']"
                    :id_clip="music?.StatMusic3?.id_clip"
                    :btnATP=true
                    from="histo"
                ></Music>
            </div>
        </div>
    </div>
</template>

<script>
import Music from '@/components/Music.vue';
import { loadHistorique } from '../api';

export default ({
    name: "MusicPage",
    props: ["userConnected", "device"],
    components: {
        Music
    },
    data() {
        return {
            current_video_id: "",
            video_playing: false,
            API_KEY: 'AIzaSyA8apjRRfjCHmu6M_4q_r3kUbnO_qJ7xfk',
            API_URL: 'https://www.googleapis.com/youtube/v3/search',
            VIDEO_DETAILS_URL: 'https://www.googleapis.com/youtube/v3/videos',
            serpAPI_KEY: '777faa1853ab2cc4bfb9c2b265b2147cc6167016356d283bbfc7cb61903009a8',
            loading: false,
            clicked: false,
            listMusicsHisto: Array(),
            listMusicsSearch: Array(),
        };
    },
    methods: {
        async init(){
            console.log("device :", this.device)
            let histo = await loadHistorique()
            console.log(histo.data)
            this.listMusicsHisto = histo.data
        },
        logout(){
            this.$router.push('/')
        },
        async setSearchResult(list) {
            this.listMusicsSearch = list
        },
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

<style scopped>

.canBeFocused:focus {
    background-color: pink;
}


#historique{
    overflow-y: auto; 
    max-height: calc(100vh - 60px);
    display: flex;
    flex-direction: column;
    align-items: center;
}

#historique>div{
    width: 90%;
}

#searchResult>div{
    width: 90%;
}

@media screen and (min-width: 428px)  {
    .searchOneResult {
        display: flex;
        flex-direction: row;
        align-items: center;
        width: 25%;
        margin-top: 10px;
        margin-bottom: 10px;
        border: 1px solid black;
        border-radius: 15px;
        padding: 10px;
        background-color: #00ebff;
        cursor: pointer;
    }

    
    #historique>div{
        width: 30%;
    }

    #searchResult>div{
        width: 30%;
    }
}
</style>
  
