<template>
    <LoginPage />
</template>


<script>
// /signup était une seconde page de connexion, copie de celle de /.
// Elle affiche désormais exactement la même, pour qu'il n'y en ait qu'une à maintenir.
import LoginPage from './Login.vue'

export default ({
    name: "SignUpPage",
    components: { LoginPage }
})
</script>
