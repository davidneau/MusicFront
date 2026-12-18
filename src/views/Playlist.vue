<template>
    <div class="ms-pl">
        <!-- ===== vue d'ensemble : grille de tuiles ===== -->
        <section v-if="selected === null" class="ms-pl__hub" aria-labelledby="pl-hub-title">
            <h1 id="pl-hub-title" class="ms-sr-only">Playlists</h1>

            <div class="ms-pl__toolbar">
                <button class="ms-btn" @click="openCreate">
                    <svg viewBox="0 0 24 24" aria-hidden="true" class="ms-pl__icon"><path d="M11 5h2v14h-2z M5 11h14v2H5z"/></svg>
                    nouvelle playlist
                </button>
            </div>

            <p v-if="loaded && !playlists.length" class="ms-pl__empty">
                Vous n'avez pas encore de playlist. Créez la première avec « nouvelle playlist ».
            </p>

            <ul class="ms-pl__grid">
                <li v-for="(pl, index) in playlists" :key="pl.name">
                    <button
                        class="ms-pl__tile"
                        @pointerdown="tilt"
                        @click="openPlaylist(index)"
                    >
                        <span class="ms-pl__cover" :class="'is-' + coverMode(pl)" aria-hidden="true">
                            <template v-if="coverMode(pl) === 'mosaic'">
                                <img v-for="src in pl.covers.slice(0, 4)" :key="src" :src="src" alt="" loading="lazy" referrerpolicy="no-referrer">
                            </template>
                            <img v-else-if="coverMode(pl) === 'single'" :src="pl.covers[0]" alt="" loading="lazy" referrerpolicy="no-referrer">
                            <span v-else class="ms-pl__letter">{{ pl.name.charAt(0).toLowerCase() }}</span>
                        </span>
                        <span class="ms-pl__tile-name">{{ pl.name }}</span>
                        <span class="ms-pl__tile-count">{{ countLabel(pl.tracks.length) }}</span>
                    </button>
                </li>
            </ul>
        </section>

        <!-- ===== détail d'une playlist ===== -->
        <!-- clé sur l'index et pas sur le nom : un renommage ne rejoue pas l'animation d'entrée -->
        <article v-else class="ms-pl__detail" :key="selected" aria-labelledby="pl-detail-title">
            <button ref="backButton" class="ms-link" @click="closePlaylist">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.4 5.4 14 4l-8 8 8 8 1.4-1.4L8.8 12z"/></svg>
                toutes les playlists
            </button>

            <header class="ms-pl__head">
                <span class="ms-pl__cover ms-pl__cover--large" :class="'is-' + coverMode(current)" aria-hidden="true">
                    <template v-if="coverMode(current) === 'mosaic'">
                        <img v-for="src in current.covers.slice(0, 4)" :key="src" :src="src" alt="" referrerpolicy="no-referrer">
                    </template>
                    <img v-else-if="coverMode(current) === 'single'" :src="current.covers[0]" alt="" referrerpolicy="no-referrer">
                    <span v-else class="ms-pl__letter">{{ current.name.charAt(0).toLowerCase() }}</span>
                </span>

                <div class="ms-pl__head-text">
                    <h1 id="pl-detail-title" class="ms-pl__name">{{ current.name }}</h1>
                    <p class="ms-pl__count">{{ countLabel(current.tracks.length) }}</p>
                    <div class="ms-pl__actions">
                        <button class="ms-btn ms-btn--accent" :disabled="!current.tracks.length" @click="playPlaylist(current.tracks)">
                            <svg viewBox="0 0 24 24" aria-hidden="true" class="ms-pl__icon"><path d="M14.8 4H20v5.2l-1.9-1.9-3.7 3.7-1.4-1.4 3.7-3.7zM4 5.4 5.4 4 20 18.6 18.6 20zM20 14.8V20h-5.2l1.9-1.9-3.2-3.2 1.4-1.4 3.2 3.2z"/></svg>
                            lecture aléatoire
                        </button>
                        <button v-if="current.tracks.length" class="ms-btn ms-btn--quiet" :aria-pressed="editing" @click="editing = !editing">
                            {{ editing ? 'terminé' : 'modifier' }}
                        </button>
                        <button ref="renameButton" class="ms-btn ms-btn--quiet" @click="openRename">renommer</button>
                    </div>
                </div>
            </header>

            <p v-if="!current.tracks.length" class="ms-pl__empty">
                Aucun titre pour l'instant : ajoutez-en avec le bouton + à côté d'un morceau.
            </p>

            <ul class="ms-pl__tracks" :class="{ 'is-editing': editing }">
                <li v-for="(music, index) in current.tracks" :key="music.id_yt + '-' + index" class="ms-pl__track">
                    <img class="ms-pl__track-cover" :src="music.Image" alt="" width="48" height="48" loading="lazy" referrerpolicy="no-referrer">
                    <span class="ms-pl__track-text">
                        <span class="ms-pl__track-title">{{ music.Title }}</span>
                        <span class="ms-pl__track-artist">{{ music.Artist }}</span>
                    </span>
                    <button
                        v-if="editing"
                        class="ms-btn-circle ms-btn-circle--sm"
                        :aria-label="'Retirer ' + music.Title + ' de la playlist'"
                        @click="deleteSongFromPL(music.id_yt)"
                    >
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.4 5 5 6.4 10.6 12 5 17.6 6.4 19l5.6-5.6 5.6 5.6 1.4-1.4-5.6-5.6L19 6.4 17.6 5 12 10.6z"/></svg>
                    </button>
                </li>
            </ul>
        </article>

        <!-- ===== création ===== -->
        <div v-show="createPlaylistPopup" class="ms-dialog" role="dialog" aria-labelledby="pl-create-title" @keydown.esc="createPlaylistPopup = false">
            <h2 id="pl-create-title" class="ms-dialog__title">nouvelle playlist</h2>
            <label class="ms-pl__label" for="pl-create-name">nom</label>
            <input id="pl-create-name" ref="nameInput" type="text" class="ms-field" v-model="namePlaylist" @keyup.enter="createPlaylistYT">
            <div class="ms-dialog__actions">
                <button class="ms-btn ms-btn--accent" :disabled="!namePlaylist.trim()" @click="createPlaylistYT">créer</button>
                <button class="ms-btn ms-btn--quiet" @click="createPlaylistPopup = false">annuler</button>
            </div>
        </div>

        <!-- ===== renommage ===== -->
        <div v-if="renamePopup" class="ms-dialog" role="dialog" aria-labelledby="pl-rename-title" @keydown.esc="closeRename">
            <h2 id="pl-rename-title" class="ms-dialog__title">renommer la playlist</h2>
            <label class="ms-pl__label" for="pl-rename-name">nouveau nom</label>
            <input
                id="pl-rename-name"
                ref="renameInput"
                v-model="newName"
                type="text"
                class="ms-field"
                :aria-invalid="renameError ? 'true' : null"
                :aria-describedby="renameError ? 'pl-rename-error' : null"
                @input="renameError = ''"
                @keyup.enter="submitRename"
            >
            <p v-if="renameError" id="pl-rename-error" class="ms-form__error" role="alert">{{ renameError }}</p>
            <div class="ms-dialog__actions">
                <button class="ms-btn ms-btn--accent" :disabled="!canRename" @click="submitRename">
                    {{ renaming ? 'renommage…' : 'renommer' }}
                </button>
                <button class="ms-btn ms-btn--quiet" @click="closeRename">annuler</button>
            </div>
        </div>
    </div>
</template>


<script>
import { createPlaylist, getPlaylists, deleteSongFromPlaylist, renamePlaylist } from '@/api';
import { usePlaylistStore } from '@/stores/playlist.js';

// image générique renvoyée quand un titre n'a pas de pochette
const PLACEHOLDER_IMG = 'https://upload.wikimedia.org/wikipedia/commons/9/97/Music_-_The_Noun_Project.svg'

export default ({
    name: "LoginPage",
    data() {
        return {
            createPlaylistPopup: false,
            namePlaylist: "",
            titlePlaylists: Array(),
            listPlaylists: Array(),
            playlistEdit: [],
            titlePlaylistEdit: "",
            loaded: false,
            selected: null,   // index de la playlist ouverte, null = vue d'ensemble
            editing: false,
            renamePopup: false,
            newName: "",
            renameError: "",
            renaming: false,
        }
    },
    computed: {
        playlists() {
            return this.titlePlaylists.map((name, i) => {
                const tracks = this.listPlaylists[i] || []
                const covers = [...new Set(tracks.map(m => m.Image).filter(src => src && src !== PLACEHOLDER_IMG))]
                return { name, tracks, covers }
            })
        },
        current() {
            return this.selected === null ? null : this.playlists[this.selected]
        },
        canRename() {
            const name = this.newName.trim()
            return !this.renaming && name !== "" && name !== this.current?.name
        }
    },
    methods: {
        coverMode(pl) {
            if (pl.covers.length >= 4) return 'mosaic'
            if (pl.covers.length >= 1) return 'single'
            return 'letter'
        },
        countLabel(n) {
            if (n === 0) return 'vide'
            return n === 1 ? '1 titre' : `${n} titres`
        },
        // effet Metro : la tuile s'enfonce du côté où l'on appuie
        tilt(event) {
            const rect = event.currentTarget.getBoundingClientRect()
            const x = (event.clientX - rect.left) / rect.width - 0.5
            const y = (event.clientY - rect.top) / rect.height - 0.5
            event.currentTarget.style.setProperty('--tilt-x', `${(x * 12).toFixed(1)}deg`)
            event.currentTarget.style.setProperty('--tilt-y', `${(-y * 12).toFixed(1)}deg`)
        },
        openPlaylist(index) {
            this.selected = index
            this.editing = false
            this.titlePlaylistEdit = this.titlePlaylists[index]
            this.playlistEdit = this.listPlaylists[index]
            this.$nextTick(() => this.$refs.backButton?.focus())
        },
        closePlaylist() {
            const index = this.selected
            this.selected = null
            this.editing = false
            this.renamePopup = false
            // rend le focus à la tuile d'où l'on venait (navigation au clavier)
            this.$nextTick(() => this.$el.querySelectorAll('.ms-pl__tile')[index]?.focus())
        },
        // touche « précédent » (appelée par App) : le détail d'une playlist revient à la grille
        onRemoteBack() {
            if (this.selected === null) return false
            this.closePlaylist()
            return true
        },
        openCreate() {
            this.createPlaylistPopup = true
            this.$nextTick(() => this.$refs.nameInput?.focus())
        },
        openRename() {
            this.newName = this.current.name
            this.renameError = ""
            this.renamePopup = true
            this.$nextTick(() => this.$refs.renameInput?.select())
        },
        closeRename() {
            this.renamePopup = false
            this.$nextTick(() => this.$refs.renameButton?.focus())
        },
        submitRename() {
            if (!this.canRename) return
            const oldName = this.current.name
            const name = this.newName.trim()
            if (this.titlePlaylists.includes(name)) {
                this.renameError = "Une autre playlist porte déjà ce nom : choisissez-en un autre."
                return
            }
            this.renaming = true
            renamePlaylist({ nomPlaylist: oldName, nouveauNom: name })
            .then(() => {
                this.titlePlaylists[this.selected] = name
                this.titlePlaylistEdit = name
                // la fenêtre « ajouter à une playlist » lit la liste du store
                usePlaylistStore().rename(oldName, name)
                this.closeRename()
            })
            .catch((err) => {
                console.error('Erreur:', err.response)
                this.renameError = this.renameErrorMessage(err)
            })
            .finally(() => {
                this.renaming = false
            })
        },
        // traduit la réponse du serveur en consigne pour l'utilisateur
        renameErrorMessage(err) {
            if (!err.response) return "Le serveur ne répond pas. Vérifiez votre connexion et réessayez."
            if (err.response.status === 409) return "Une autre playlist porte déjà ce nom : choisissez-en un autre."
            if (err.response.status === 404) return "Cette playlist n'existe plus. Rechargez la page pour mettre la liste à jour."
            return "Le renommage a échoué. Réessayez dans un instant."
        },
        playPlaylist(playlist){
            console.log(playlist)
            this.$emit("playvideo", {"playlist": playlist.map((el) => el.id_yt), "from": "playlist"})
            this.$emit("displayPlaylist", {"playlist": playlist})
        },
        createPlaylistYT() {
            const name = this.namePlaylist.trim()
            if (!name) return
            let payload = {"nomPlaylist": name}
            createPlaylist(payload)
            .then(() => {
                // affiche la nouvelle playlist sans recharger la page
                this.titlePlaylists.push(name)
                this.listPlaylists.push([])
                usePlaylistStore().playlists[name] = []
                this.createPlaylistPopup = false
                this.namePlaylist = ""
            })
        },
        getPlaylistYT() {
            getPlaylists()
            .then((response) => {
                console.log(response.data.Playlist)
                let pls = response.data.Playlist
                // la fenêtre « ajouter à une playlist » lit la même liste
                usePlaylistStore().playlists = pls
                Object.keys(pls).forEach((el) => {
                    this.titlePlaylists.push(el)
                    this.listPlaylists.push(pls[el])
                })
                this.loaded = true
                console.log(this.titlePlaylists)
                console.log(this.listPlaylists)
            })
        },
        deleteSongFromPL(music_id){
            console.log(music_id)
            let payload = {"music_id": music_id, "playlist": this.titlePlaylistEdit}
            deleteSongFromPlaylist(payload)
            this.playlistEdit = this.playlistEdit.filter(user => user.id_yt !== music_id)
            // garde la grille et le détail à jour
            if (this.selected !== null) this.listPlaylists[this.selected] = this.playlistEdit
            console.log(this.playlistEdit)
        }
    },
    mounted(){
        this.getPlaylistYT()
    }
})
</script>

<style scoped>
.ms-pl {
    padding: var(--ms-space-2) var(--ms-gutter) var(--ms-space-7);
}

.ms-pl__icon {
    width: 18px;
    height: 18px;
    fill: currentColor;
}

.ms-pl__empty {
    max-width: 60ch;
    margin: var(--ms-space-5) 0;
    color: var(--ms-text-dim);
}

/* ---------- vue d'ensemble ---------- */
.ms-pl__toolbar {
    display: flex;
    gap: var(--ms-space-3);
    margin-bottom: var(--ms-space-5);
}

.ms-pl__grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
    gap: var(--ms-space-5) var(--ms-space-4);
    margin: 0;
    padding: 0;
    list-style: none;
}

.ms-pl__tile {
    display: flex;
    flex-direction: column;
    width: 100%;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    text-align: left;
    cursor: pointer;
}

.ms-pl__tile .ms-pl__cover {
    transition: transform 0.12s ease-out;
}

.ms-pl__tile:active .ms-pl__cover {
    transform: perspective(600px) rotateY(var(--tilt-x, 0deg)) rotateX(var(--tilt-y, 0deg)) scale(0.97);
}

.ms-pl__tile-name {
    margin-top: 10px;
    overflow: hidden;
    font-size: 17px;
    font-weight: var(--ms-fw-bold);
    letter-spacing: -0.01em;
    line-height: 1.25;
    text-overflow: ellipsis;
    white-space: nowrap;
    transition: color var(--ms-dur-fast);
}

.ms-pl__tile:hover .ms-pl__tile-name,
.ms-pl__tile:focus-visible .ms-pl__tile-name {
    color: var(--ms-orange);
}

.ms-pl__tile-count {
    color: var(--ms-text-dim);
    font-size: var(--ms-fs-small);
}

/* ---------- pochette : mosaïque, image seule ou lettre ---------- */
.ms-pl__cover {
    display: grid;
    width: 100%;
    aspect-ratio: 1;
    overflow: hidden;
    background: var(--ms-surface);
}

.ms-pl__cover.is-mosaic {
    grid-template-columns: 1fr 1fr;
}

.ms-pl__cover img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.ms-pl__letter {
    align-self: end;
    padding: 0 14px 6px;
    font-size: 72px;
    font-weight: var(--ms-fw-bold);
    letter-spacing: -0.04em;
    line-height: 1;
}

/* ---------- détail ---------- */
.ms-pl__detail {
    animation: ms-pl-turn var(--ms-dur-slow) var(--ms-ease);
}

@keyframes ms-pl-turn {
    from { opacity: 0; transform: translateX(48px); }
    to { opacity: 1; transform: none; }
}

.ms-pl__head {
    display: grid;
    grid-template-columns: 220px minmax(0, 1fr);
    align-items: end;
    gap: var(--ms-space-6);
    margin: var(--ms-space-4) 0 var(--ms-space-6);
}

.ms-pl__cover--large .ms-pl__letter {
    font-size: 110px;
}

.ms-pl__name {
    margin: 0;
    font-size: clamp(36px, 5vw, 60px);
    font-weight: var(--ms-fw-bold);
    letter-spacing: -0.04em;
    line-height: 1;
    overflow-wrap: anywhere;
}

.ms-pl__count {
    margin-top: var(--ms-space-2);
    color: var(--ms-text-dim);
    font-size: 16px;
}

.ms-pl__actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--ms-space-3);
    margin-top: var(--ms-space-5);
}

/* titres : liste compacte, deux colonnes sur grand écran */
.ms-pl__tracks {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
    gap: var(--ms-space-3) var(--ms-space-6);
    margin: 0;
    padding: 0;
    list-style: none;
}

.ms-pl__track {
    display: flex;
    align-items: center;
    gap: var(--ms-space-3);
    min-width: 0;
}

.ms-pl__track-cover {
    flex: none;
    width: 48px;
    height: 48px;
    object-fit: cover;
    background: var(--ms-surface);
}

.ms-pl__track-text {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
}

.ms-pl__track-title,
.ms-pl__track-artist {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.ms-pl__track-title {
    font-size: 15px;
    line-height: 1.3;
}

.ms-pl__track-artist {
    color: var(--ms-text-dim);
    font-size: var(--ms-fs-small);
}

/* ---------- création ---------- */
.ms-pl__label {
    margin-bottom: -6px;
    color: var(--ms-text-dim);
    font-size: var(--ms-fs-small);
}

/* ---------- mobile ---------- */
@media (max-width: 900px) {
    .ms-pl__grid {
        grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
        gap: var(--ms-space-4) var(--ms-space-3);
    }

    .ms-pl__head {
        grid-template-columns: 120px minmax(0, 1fr);
        gap: var(--ms-space-4);
    }

    .ms-pl__cover--large .ms-pl__letter {
        font-size: 64px;
    }

    .ms-pl__tracks {
        grid-template-columns: minmax(0, 1fr);
    }
}

@media (max-width: 480px) {
    .ms-pl__head {
        grid-template-columns: minmax(0, 1fr);
    }

    .ms-pl__cover--large {
        width: 160px;
    }
}
</style>
