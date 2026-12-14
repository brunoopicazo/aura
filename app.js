
/* =========================================
   AURA | APPLICATION CONTROLLER
   Interacción y funcionamiento de las vistas
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const page = document.body.dataset.page;

    const $ = id => document.getElementById(id);

    let currentLooks = [];

    // Evitar que los datos externos se interpreten como HTML

    function escapeHTML(value) {

        return String(value ?? "").replace(
            /[&<>"']/g,
            char => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            })[char]
        );
    }

    // Recuperar preferencias del usuario

    function getProfile() {

        try {

            return JSON.parse(
                localStorage.getItem("aura-profile")
            ) || {};

        } catch {

            return {};
        }
    }

    // Crear tarjetas visuales de outfits

    function createCard(look) {

        const e = escapeHTML;

        const saved = OutfitEngine.isSaved(look.id);

        return `
            <div class="col-12 col-md-6 col-xl-4">

                <article class="outfit-card">

                    <div class="outfit-image">

                        <img
                            src="${e(look.image)}"
                            alt="${e(look.name)}"
                            loading="lazy"
                            onerror="this.hidden=true"
                        >

                        <span class="outfit-label">
                            ${e(look.style)}
                        </span>

                    </div>

                    <div class="outfit-info">

                        <span class="eyebrow">
                            AURA CURATED COLLECTION
                        </span>

                        <h3>${e(look.name)}</h3>

                        <p>${e(look.description)}</p>

                        <div class="outfit-meta">

                            <span>
                                <i class="bi bi-thermometer-half"></i>
                                ${e(look.temperature)}°C
                            </span>

                            <span>${e(look.climate)}</span>

                            <span>${e(look.occasion)}</span>

                        </div>

                        <p>
                            <strong>Prendas:</strong>
                            ${e(look.clothing)}
                        </p>

                        <p>
                            <strong>Calzado:</strong>
                            ${e(look.shoes)}
                        </p>

                        <p>
                            <strong>Paleta:</strong>
                            ${e(look.colors)}
                        </p>

                        <p>
                            <strong>Accesorios:</strong>
                            ${e(look.accessories.join(", "))}
                        </p>

                        <p>${e(look.occasionTip)}</p>

                        <p>${e(look.reason)}</p>

                        <button
                            class="save-button ${saved ? "saved" : ""}"
                            data-look-id="${e(look.id)}"
                            aria-pressed="${saved}"
                        >
                            <i class="bi ${saved ? "bi-bookmark-check-fill" : "bi-bookmark"}"></i>

                            ${saved ? "Saved" : "Save Look"}

                        </button>

                    </div>

                </article>

            </div>
        `;
    }

    // Mostrar mensajes cuando no existen resultados

    function showEmpty(container, message) {

        if (!container) return;

        container.innerHTML = `
            <div class="col-12">
                <div class="empty-state">
                    <i class="bi bi-stars"></i>
                    <p>${escapeHTML(message)}</p>
                </div>
            </div>
        `;
    }

    // Mostrar catálogo de outfits

    function renderLooks(containerId, looks) {

        const container = $(containerId);

        if (!container) return;

        currentLooks = looks;

        if (!looks.length) {

            showEmpty(
                container,
                "No encontramos outfits para esta selección."
            );

            return;
        }

        container.innerHTML = looks
            .map(createCard)
            .join("");
    }

    // Guardar y eliminar looks favoritos

    document.addEventListener("click", event => {

        const button = event.target.closest(
            "[data-look-id]"
        );

        if (!button) return;

        const id = button.dataset.lookId;

        const look = currentLooks.find(
            item => item.id === id
        );

        if (!look) return;

        try {

            if (OutfitEngine.isSaved(id)) {

                OutfitEngine.removeLook(id);

                button.classList.remove("saved");

                button.setAttribute(
                    "aria-pressed",
                    "false"
                );

                button.innerHTML = `
                    <i class="bi bi-bookmark"></i>
                    Save Look
                `;

            } else {

                OutfitEngine.saveLook(look);

                button.classList.add("saved");

                button.setAttribute(
                    "aria-pressed",
                    "true"
                );

                button.innerHTML = `
                    <i class="bi bi-bookmark-check-fill"></i>
                    Saved
                `;
            }

            if (page === "wardrobe") {
                renderWardrobe();
            }

        } catch {

            alert("No se pudo actualizar el guardarropa.");
        }
    });

    // =========================================
    // DISCOVER
    // =========================================

    function updateDiscover(weather) {

        const looks =
            OutfitEngine.getTodayLooks(weather);

        renderLooks("today-looks", looks);
    }

    if (page === "discover") {

        document.addEventListener(
            "aura:weather-updated",
            event => updateDiscover(event.detail)
        );

        if (window.auraWeather) {

            updateDiscover(window.auraWeather);
        }
    }

    // =========================================
    // LOOKS
    // =========================================

    function updateCatalog() {

        if (!window.auraWeather) {

            showEmpty(
                $("looks-grid"),
                "Consulta una ciudad para obtener recomendaciones."
            );

            return;
        }

        const style =
            $("filter-style")?.value || "Todos";

        const occasion =
            $("filter-occasion")?.value || "Casual";

        const search =
            $("filter-search")?.value
                .trim()
                .toLowerCase() || "";

        const climate =
            $("filter-climate")?.value || "Todos";

        let looks = OutfitEngine.getAllLooks(
            window.auraWeather,
            style,
            occasion
        );

        if (climate !== "Todos") {

            looks = looks.filter(
                look => look.climateKey === climate
            );
        }

        if (search) {

            looks = looks.filter(look => {

                const content = [
                    look.name,
                    look.style,
                    look.description,
                    look.clothing,
                    look.colors
                ].join(" ").toLowerCase();

                return content.includes(search);
            });
        }

        renderLooks("looks-grid", looks);

        if ($("results-count")) {

            $("results-count").textContent =
                `${looks.length} looks encontrados`;
        }
    }

    if (page === "looks") {

        const params = new URLSearchParams(
            window.location.search
        );

        if ($("filter-style") && params.has("style")) {

            const style = params.get("style");

            const valid = OutfitEngine.styles.some(
                item => item.style === style
            );

            if (valid) {
                $("filter-style").value = style;
            }
        }

        if ($("filter-search") && params.has("q")) {

            $("filter-search").value =
                params.get("q");
        }

        [
            "filter-style",
            "filter-occasion",
            "filter-climate",
            "filter-search"

        ].forEach(id => {

            $(id)?.addEventListener(
                "input",
                updateCatalog
            );
        });

        document.addEventListener(
            "aura:weather-updated",
            updateCatalog
        );

        if (window.auraWeather) {
            updateCatalog();
        }
    }

    // =========================================
    // CREATE MY LOOK
    // =========================================

    if (page === "create-look") {

        const form = $("create-look-form");

        const profile = getProfile();

        if ($("create-style") && profile.style) {

            $("create-style").value =
                profile.style;
        }

        if ($("create-city") && profile.city) {

            $("create-city").value =
                profile.city;
        }

        form?.addEventListener(
            "submit",
            async event => {

                event.preventDefault();

                const button =
                    form.querySelector(
                        'button[type="submit"]'
                    );

                const status = $("create-status");

                if (button) button.disabled = true;

                if (status) {

                    status.textContent =
                        "Analizando el clima y tu estilo...";
                }

                try {

                    const city =
                        $("create-city").value.trim();

                    const style =
                        $("create-style").value;

                    const occasion =
                        $("create-occasion").value;

                    const weather =
                        await WeatherAPI.loadWeather(city);

                    if (!weather) {

                        throw new Error(
                            "No fue posible consultar el clima. Intenta con otra ciudad."
                        );
                    }

                    const look = OutfitEngine.generate(
                        weather,
                        style,
                        occasion
                    );

                    renderLooks(
                        "generated-look",
                        [look]
                    );

                    if (status) {

                        status.textContent =
                            `Look personalizado para ${weather.city} · ${Math.round(weather.temperature)}°C`;
                    }

                } catch (error) {

                    if (status) {

                        status.textContent =
                            error.message;
                    }

                } finally {

                    if (button) {
                        button.disabled = false;
                    }
                }
            }
        );
    }

    // =========================================
    // WARDROBE
    // =========================================

    function renderWardrobe() {

        const saved = OutfitEngine.getSavedLooks();

        const filter =
            $("wardrobe-filter")?.value || "Todos";

        const filtered = filter === "Todos"
            ? saved
            : saved.filter(
                look => look.style === filter
            );

        if ($("wardrobe-count")) {

            $("wardrobe-count").textContent =
                `${saved.length} looks guardados`;
        }

        if (!filtered.length) {

            currentLooks = [];

            showEmpty(
                $("wardrobe-grid"),
                "Tu colección está vacía. Explora Looks y guarda tus outfits favoritos."
            );

            return;
        }

        renderLooks(
            "wardrobe-grid",
            filtered
        );
    }

    if (page === "wardrobe") {

        renderWardrobe();

        $("wardrobe-filter")?.addEventListener(
            "change",
            renderWardrobe
        );
    }

    // =========================================
    // PROFILE
    // =========================================

    if (page === "profile") {

        const profile = getProfile();

        const fields = {
            "profile-name": "name",
            "profile-city": "city",
            "profile-style": "style",
            "profile-size": "size"
        };

        Object.entries(fields).forEach(
            ([id, key]) => {

                if ($(id) && profile[key]) {

                    $(id).value = profile[key];
                }
            }
        );

        $("profile-form")?.addEventListener(
            "submit",
            event => {

                event.preventDefault();

                const updatedProfile = {

                    name: $("profile-name").value.trim(),

                    city: $("profile-city").value.trim(),

                    style: $("profile-style").value,

                    size: $("profile-size").value

                };

                try {

                    localStorage.setItem(
                        "aura-profile",
                        JSON.stringify(updatedProfile)
                    );

                    if ($("profile-status")) {

                        $("profile-status").textContent =
                            "Tus preferencias se guardaron correctamente.";
                    }

                } catch {

                    if ($("profile-status")) {

                        $("profile-status").textContent =
                            "No se pudieron guardar las preferencias.";
                    }
                }
            }
        );

        if ($("profile-saved-count")) {

            $("profile-saved-count").textContent =
                OutfitEngine.getSavedLooks().length;
        }
    }

    console.log(
        "AURA | Application initialized:",
        page
    );

});
