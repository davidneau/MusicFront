<template>
    <div class="ms-dialog ms-amtp" role="dialog" aria-labelledby="amtp-title" @keydown.esc="close">
        <template v-if="!addedTo">
            <h2 id="amtp-title" class="ms-dialog__title">ajouter à une playlist</h2>

            <ul v-if="playlistNames.length" class="ms-amtp__list">
                <li v-for="pl in playlistNames" :key="pl">
                    <button class="ms-amtp__item" :disabled="sending" @click="addSongToPlaylistYT(pl)">{{ pl }}</button>
                </li>
            </ul>
            <p v-else-if="playlistStore.loading" class="ms-amtp__note">Chargement de vos playlists…</p>
            <p v-else-if="playlistStore.loadError" class="ms-amtp__error" role="alert">Vos playlists n'ont pas pu être chargées. Fermez la fenêtre et rouvrez-la pour réessayer.</p>
            <p v-else class="ms-amtp__note">Vous n'avez pas encore de playlist. Créez-en une depuis l'onglet playlists.</p>

            <p v-if="error" class="ms-amtp__error" role="alert">{{ error }}</p>

            <div class="ms-dialog__actions">
                <button class="ms-btn ms-btn--quiet" @click="close">annuler</button>
            </div>
        </template>

        <p v-else id="amtp-title" class="ms-dialog__title ms-amtp__done" role="status">ajouté à « {{ addedTo }} »</p>
    </div>
</template>


<script>
import { addSongToPlaylist } from '@/api';
import { usePlaylistStore } from '@/stores/playlist';

export default ({
    name: "AddMusicToPlaylistPopup",

    data(){
        return{
            videoID: "",
            playlistStore: usePlaylistStore(),
            sending: false,
            addedTo: "",
            error: ""
        }
    },
    props: ["music_id"],
    emits: ["closePopup"],
    computed: {
        playlistNames() {
            return Object.keys(this.playlistStore.playlists || {})
        }
    },
    methods: {
        addSongToPlaylistYT(playlistName){
            this.videoID = this.music_id
            this.sending = true
            this.error = ""
            addSongToPlaylist({videoID: this.playlistStore.musicIdToAdd, nomPlaylist: playlistName})
            .then(() => {
                // confirmation dans la fenêtre, puis fermeture
                this.addedTo = playlistName
                setTimeout(() => this.close(), 1400)
            })
            .catch(() => {
                this.error = "L'ajout n'a pas abouti. Réessayez dans un instant."
            })
            .finally(() => {
                this.sending = false
            })
        },
        close(){
            this.$emit("closePopup")
            this.addedTo = ""
            this.error = ""
        },
        // appelé par App à l'ouverture, pour la navigation au clavier
        focusFirst(){
            this.$el.querySelector('.ms-amtp__item, .ms-btn')?.focus()
        }
    },
    mounted(){
        console.log("init playlist :", this.playlistStore.playlists)
    }
});
</script>

<style scoped>
.ms-amtp {
    position: fixed;
    max-height: min(560px, calc(100dvh - 48px));
}

.ms-amtp__list {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin: 0;
    padding: 0;
    overflow-y: auto;
    list-style: none;
}

.ms-amtp__item {
    width: 100%;
    padding: 10px 12px;
    border: 0;
    background: transparent;
    color: var(--ms-white);
    font-size: 17px;
    font-weight: var(--ms-fw-bold);
    letter-spacing: -0.01em;
    text-align: left;
    cursor: pointer;
    transition: background var(--ms-dur-fast);
}

.ms-amtp__item:hover,
.ms-amtp__item:focus-visible {
    background: var(--ms-surface-hover);
}

.ms-amtp__item:active {
    transform: scale(0.98);
}

.ms-amtp__item:disabled {
    opacity: 0.5;
    cursor: default;
}

.ms-amtp__note {
    color: var(--ms-text-dim);
}

.ms-amtp__error {
    color: var(--ms-orange);
}

.ms-amtp__done {
    padding: 8px 0;
}
</style>
