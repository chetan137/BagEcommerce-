

        mapboxgl.accessToken = mapToken;
console.log('Mapbox Access Token:', mapToken);

        const map = new mapboxgl.Map({
            container: 'map',
            style: 'mapbox://styles/mapbox/satellite-streets-v12',
            center: JSON.parse(coordinates),
            zoom: 12,

        });
        const coords = JSON.parse(coordinates);
console.log('Parsed Coordinates:', coords);

    console.log(JSON.parse(coordinates));

         const marker = new mapboxgl.Marker({color:"red"})
         .setLngLat(JSON.parse(coordinates))
         .setPopup(new mapboxgl.Popup({offset:25})
         .setHTML("<p> <br/> exact location will be provide after orderd<p/>"))
         .addTo(map);
