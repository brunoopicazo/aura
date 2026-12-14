
/* =========================================
   AURA | OUTFIT ENGINE
   Motor de recomendaciones personalizadas
========================================= */

const OutfitEngine = (() => {

    // Catálogo de estilos

    const styles = [
        {
            id: "minimal",
            name: "Quiet Luxury",
            style: "Minimal",
            image: "images/minimal.jpg",
            description: "Siluetas limpias, tonos neutros y elegancia sin esfuerzo.",
            colors: "Negro, blanco y gris",
            warm: "Camiseta de algodón y pantalón recto",
            mild: "Camisa blanca y pantalón sastre",
            cool: "Suéter ligero y pantalón recto",
            cold: "Abrigo de lana y suéter de cuello alto",
            shoes: "Sneakers blancos o mocasines"
        },
        {
            id: "street",
            name: "Urban Cool",
            style: "Street Luxe",
            image: "images/street.jpg",
            description: "Una interpretación sofisticada de la moda urbana.",
            colors: "Negro, gris y oliva",
            warm: "Camiseta oversized y bermudas",
            mild: "Camiseta oversized y pantalón cargo",
            cool: "Chaqueta bomber y pantalón cargo",
            cold: "Chaqueta acolchada y hoodie",
            shoes: "Sneakers urbanos"
        },
        {
            id: "clean",
            name: "Clean Fit",
            style: "Clean",
            image: "images/clean.jpg",
            description: "Prendas esenciales con una estética fresca y contemporánea.",
            colors: "Blanco, crema y beige",
            warm: "Camisa de lino y pantalón ligero",
            mild: "Camisa Oxford y pantalón beige",
            cool: "Cárdigan y pantalón chino",
            cold: "Abrigo beige y suéter de punto",
            shoes: "Sneakers minimalistas"
        },
        {
            id: "y2k",
            name: "Retro Future",
            style: "Y2K",
            image: "images/y2k.jpg",
            description: "Inspiración de los años 2000 con actitud contemporánea.",
            colors: "Azul denim, gris y plata",
            warm: "Camiseta gráfica y bermudas denim",
            mild: "Camiseta ajustada y jeans baggy",
            cool: "Chaqueta denim y jeans anchos",
            cold: "Chaqueta acolchada y jeans baggy",
            shoes: "Sneakers retro"
        },
        {
            id: "old-money",
            name: "Effortless Chic",
            style: "Old Money",
            image: "images/old-money.jpg",
            description: "Elegancia atemporal inspirada en el lujo discreto.",
            colors: "Marfil, camel y azul marino",
            warm: "Polo de punto y pantalón de lino",
            mild: "Camisa de lino y pantalón sastre",
            cool: "Suéter de punto y pantalón clásico",
            cold: "Abrigo camel y suéter de lana",
            shoes: "Mocasines clásicos"
        },
        {
            id: "night",
            name: "After Dark",
            style: "Night",
            image: "images/night.jpg",
            description: "Una propuesta nocturna de contrastes y sofisticación.",
            colors: "Negro, carbón y plata",
            warm: "Camisa negra ligera y pantalón fluido",
            mild: "Camisa negra y pantalón sastre",
            cool: "Chaqueta de piel y pantalón negro",
            cold: "Abrigo negro y suéter de cuello alto",
            shoes: "Botines negros o zapatos elegantes"
        }
    ];

    // Recomendaciones según la ocasión

    const occasions = {
        "Universidad": "Prioriza comodidad y añade una mochila funcional.",
        "Trabajo": "Utiliza prendas estructuradas y accesorios discretos.",
        "Casual": "Mantén una combinación relajada y versátil.",
        "Date": "Complementa con accesorios elegantes y tonos armoniosos.",
        "Party": "Añade accesorios llamativos y detalles contemporáneos.",
        "Night out": "Prioriza tonos oscuros y acabados sofisticados."
    };

    // Clasificar la sensación térmica

    function getClimate(weather) {

        const temperature =
            weather.feelsLike ?? weather.temperature;

        if (temperature < 12) {
            return {
                key: "cold",
                label: "Frío"
            };
        }

        if (temperature < 20) {
            return {
                key: "cool",
                label: "Fresco"
            };
        }

        if (temperature < 27) {
            return {
                key: "mild",
                label: "Templado"
            };
        }

        return {
            key: "warm",
            label: "Caluroso"
        };
    }

    // Interpretar lluvia y viento

    function getAccessories(weather) {

        const accessories = [];

        const rainyCodes = [
            51, 53, 55, 56, 57,
            61, 63, 65, 66, 67,
            80, 81, 82, 95, 96, 99
        ];

        const isRaining =
            weather.precipitation > 0 ||
            weather.rainProbability >= 40 ||
            rainyCodes.includes(weather.weatherCode);

        if (isRaining) {
            accessories.push(
                "Impermeable y paraguas"
            );
            accessories.push(
                "Calzado resistente al agua"
            );
        }

        if (weather.wind >= 25) {
            accessories.push(
                "Chaqueta cortavientos"
            );
        }

        if (weather.feelsLike < 8) {
            accessories.push(
                "Bufanda y guantes"
            );
        }

        if (weather.weatherCode === 0 &&
            weather.temperature >= 20) {

            accessories.push(
                "Lentes de sol"
            );
        }

        if (!accessories.length) {
            accessories.push(
                "Accesorios minimalistas"
            );
        }

        return accessories;
    }

    // Generar un outfit personalizado

    function generate(
        weather,
        selectedStyle = "Minimal",
        occasion = "Casual"
    ) {

        if (!weather) {
            throw new Error(
                "Primero debes consultar el clima."
            );
        }

        const style = styles.find(
            item => item.style === selectedStyle
        ) || styles[0];

        const climate = getClimate(weather);

        const accessories = getAccessories(weather);

        const rainy = accessories.includes(
            "Calzado resistente al agua"
        );

        return {

            id: `${style.id}-${climate.key}-${occasion}`,

            name: style.name,

            style: style.style,

            image: style.image,

            description: style.description,

            colors: style.colors,

            clothing: style[climate.key],

            shoes: rainy
                ? "Calzado resistente al agua"
                : style.shoes,

            accessories: accessories,

            occasion: occasion,

            occasionTip:
                occasions[occasion] ||
                occasions.Casual,

            climate: climate.label,

            climateKey: climate.key,

            temperature:
                Math.round(weather.temperature),

            city: weather.city,

            reason:
                `Este look se adapta a una sensación térmica de ${Math.round(weather.feelsLike)}°C en ${weather.city}.`,

            createdAt: new Date().toISOString()

        };
    }

    // Selección editorial del día

    function getTodayLooks(weather) {

        if (!weather) {
            return [];
        }

        const climate = getClimate(weather);

        let selectedStyles;

        switch (climate.key) {

            case "cold":
                selectedStyles = [
                    "Old Money",
                    "Street Luxe",
                    "Night"
                ];
                break;

            case "cool":
                selectedStyles = [
                    "Street Luxe",
                    "Minimal",
                    "Old Money"
                ];
                break;

            case "mild":
                selectedStyles = [
                    "Minimal",
                    "Clean",
                    "Old Money"
                ];
                break;

            default:
                selectedStyles = [
                    "Clean",
                    "Y2K",
                    "Minimal"
                ];
        }

        return selectedStyles.map(
            style => generate(
                weather,
                style,
                "Casual"
            )
        );
    }

    // Catálogo completo

    function getAllLooks(
        weather,
        selectedStyle = "Todos",
        occasion = "Casual"
    ) {

        if (!weather) {
            return [];
        }

        const filtered = selectedStyle === "Todos"
            ? styles
            : styles.filter(
                item => item.style === selectedStyle
            );

        return filtered.map(
            item => generate(
                weather,
                item.style,
                occasion
            )
        );
    }

    // Guardarropa digital

    function getSavedLooks() {

        try {

            return JSON.parse(
                localStorage.getItem("aura-wardrobe")
            ) || [];

        } catch {

            return [];
        }
    }

    function isSaved(id) {

        return getSavedLooks().some(
            item => item.id === id
        );
    }

    function saveLook(look) {

        const saved = getSavedLooks();

        if (!saved.some(item => item.id === look.id)) {

            saved.push(look);

            localStorage.setItem(
                "aura-wardrobe",
                JSON.stringify(saved)
            );
        }

        return saved;
    }

    function removeLook(id) {

        const saved = getSavedLooks().filter(
            item => item.id !== id
        );

        localStorage.setItem(
            "aura-wardrobe",
            JSON.stringify(saved)
        );

        return saved;
    }

    // Funciones disponibles para la aplicación

    return {

        styles,
        occasions,
        getClimate,
        getAccessories,
        generate,
        getTodayLooks,
        getAllLooks,
        getSavedLooks,
        isSaved,
        saveLook,
        removeLook

    };

})();
