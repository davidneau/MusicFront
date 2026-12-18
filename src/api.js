import axios from 'axios';

const API = axios.create({
  baseURL: process.env.VUE_APP_API_URL,
});

// client sans intercepteurs : sert à renouveler la session sans boucler sur une erreur 401
const AUTH = axios.create({
  baseURL: process.env.VUE_APP_API_URL,
});

// garde les jetons renvoyés par /login et /refresh
function saveSession(session) {
    localStorage.setItem('token', session.access_token);
    if (session.refresh_token) localStorage.setItem('refresh_token', session.refresh_token);
}

export function login(identifiant, password) {
    console.log(process.env.VUE_APP_API_URL)
    return API.post('/login', { 'identifiant': identifiant, 'password': password })
        .then(res => {
            saveSession(res.data);
            return res.data;
        });
}

export function getProfile() {
    console.log("getProfile")
    return API.get('/profile');
}

export function signInUser(id, mdp, email) {
    console.log("signIn")
    return API.post('/signIn', {"identifiant": id, "password": mdp, "email": email});
}

export function createPlaylist(payload) {
    console.log("createPlaylist")
    return API.post('/createPlaylist', payload);
}

// payload : { nomPlaylist: "<nom actuel>", nouveauNom: "<nouveau nom>" }
export function renamePlaylist(payload) {
    console.log("renamePlaylist")
    return API.post('/renamePlaylist', payload);
}

export function addSongToPlaylist(payload) {
    console.log("addSongToPlaylist", payload)
    return API.post('/addSongToPlaylist', payload);
}

export function deleteSongFromPlaylist(payload){
    console.log("deleteSongFromPlaylist", payload)
    return API.post('/deleteSongFromPlaylist', payload);
}

export function getPlaylist(playlistName) {
    console.log("getPlaylist")
    return API.post('/getPlaylist/' + playlistName);
}

export function getPlaylists() {
    console.log("getPlaylists")
    return API.post('/getPlaylist/');
}

export function searchYT(searchStr) {
    console.log("searchYT")
    return API.get('/searchYT/' + searchStr);
}

export function getLyrics(Artist, Title) {
    console.log("getLyrics")
    return API.get('/getLyrics', {params: {
        title: Title,
        artist: Artist
    }})
}

export function getMusicFromVideoID(id) {
    console.log("getMusicFromVideoID")
    return API.get('/getMusicFromVideoID', {params: {
        id: id,
    }})
}

// une écoute : id de la vidéo qui démarre (chanson ou clip), clicked si l'utilisateur l'a choisie
export function enregistrerEcoute(id, clicked) {
    return API.post('/ecoute', { id, clicked });
}

export function getMusic(Artist, Title) {
    console.log("getMusic")
    return API.get('/getMusic', {params: {
        title: Title,
        artist: Artist
    }})
}

export function searchMusic(searchStr) {
    console.log("searchMusic")
    return API.get('/searchMusic/' + searchStr + '/' + Date.now());
}

export function loadHistorique() {
    console.log("loadHistorique")
    return API.get('/loadHistorique/');
}

export function insertMusic(payload) {
    console.log("insertMusic")
    return API.post('/insertMusic/', payload);
}

export function getSimilarTrack(track) {
    console.log("getSimilarTrack api :", track.videoName)
    return API.get('/getSimilarTrack/' + track.videoName + '/' + track.id_yt + '/' + Date.now() + '/' + track.Title + '/' + track.Artist);
}

export const ON_ITEM_CLICK = Symbol("onItemClick")
export const OPEN_AMTP_POPUP = Symbol("open_amtp_popup")

API.interceptors.request.use(config => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

/*
 * Renouvellement automatique de la session.
 * Le jeton d'accès Supabase expire (1 h par défaut). Quand le back répond 401,
 * on demande un nouveau jeton à /refresh avec le refresh_token, puis on rejoue la requête.
 * Si la session ne peut pas être renouvelée, retour à la page de connexion.
 */

// une seule demande de renouvellement à la fois, partagée par les requêtes refusées en même temps
let refreshing = null;

function refreshSession() {
    if (!refreshing) {
        refreshing = AUTH.post('/refresh', { refresh_token: localStorage.getItem('refresh_token') })
            .then(res => {
                if (!res.data || !res.data.access_token) throw new Error("réponse de /refresh sans jeton");
                saveSession(res.data);
            })
            .finally(() => { refreshing = null; });
    }
    return refreshing;
}

// pages ouvertes sans être connecté : pas de redirection depuis celles-ci (sinon boucle de rechargements)
const PUBLIC_PAGES = ['/', '/signin', '/signup'];
let redirecting = false;

// la session ne peut pas être renouvelée : retour à la page de connexion.
// Rechargement complet : le lecteur s'arrête et l'état de l'appli repart de zéro.
function sessionExpired() {
    localStorage.removeItem('token');
    localStorage.removeItem('refresh_token');
    localStorage.setItem('userConnected', 'false');
    if (redirecting || PUBLIC_PAGES.includes(window.location.pathname.toLowerCase())) return;
    redirecting = true;
    window.location.assign('/?session=expiree');
}

// une 401 sur ces routes veut dire « mauvais identifiants », pas « session expirée »
const NO_REFRESH = ['/login', '/signIn', '/refresh'];

API.interceptors.response.use(
    response => response,
    async error => {
        const request = error.config;
        const unauthorized = error.response && error.response.status === 401;
        if (!unauthorized || !request || NO_REFRESH.includes(request.url)) {
            return Promise.reject(error);
        }
        // refusée même avec un jeton neuf, ou rien pour en demander un : page de connexion
        if (request._retried || !localStorage.getItem('refresh_token')) {
            sessionExpired();
            return Promise.reject(error);
        }

        request._retried = true;
        try {
            await refreshSession();
        } catch (refreshError) {
            sessionExpired();
            return Promise.reject(error);
        }
        return API(request);
    }
);
