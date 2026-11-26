module.exports = {
  publicPath: '/',
  pwa: {
    name: 'MyApp',  
    themeColor: '#000000',
    msTileColor: '#000000',
    appleMobileWebAppCapable: 'yes',
    appleMobileWebAppStatusBarStyle: 'black',

    workboxPluginMode: 'GenerateSW',
    workboxOptions: {
      skipWaiting: true,
      clientsClaim: true,
      cleanupOutdatedCaches: true,
      exclude: [
        /_headers$/,
        /_redirects$/,
        /\.map$/
      ]
    }
  }
}