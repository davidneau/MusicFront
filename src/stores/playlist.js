import { defineStore } from 'pinia'
import { getPlaylists } from '@/api'

export const usePlaylistStore = defineStore('playlist', {
    state: () => ({
        // playlists de l'utilisateur, par nom : { "<nom>": [<morceau>, ...] }, la forme que renvoie /getPlaylist/.
        // Un objet et pas un tableau : Vue ne signale pas une clé texte ajoutée à un tableau
        // (playlists[nom] = []), et la fenêtre « ajouter à une playlist » ne verrait pas la nouvelle playlist.
        playlists: {},
        loading: false,
        loadError: false,
        musicIdToAdd: ""
    }),

    actions: {
        // recharge la liste depuis le serveur (à l'ouverture de la fenêtre « ajouter à une playlist »)
        load() {
            this.loading = true
            this.loadError = false
            return getPlaylists()
                .then((response) => {
                    this.playlists = response.data.Playlist || {}
                })
                .catch((err) => {
                    console.error('Erreur:', err.response)
                    this.loadError = true
                })
                .finally(() => {
                    this.loading = false
                })
        },

        // après un renommage réussi côté serveur : même ordre, seul le nom change
        rename(oldName, newName) {
            this.playlists = Object.fromEntries(
                Object.entries(this.playlists).map(([name, songs]) => [name === oldName ? newName : name, songs])
            )
        }
    }
})
