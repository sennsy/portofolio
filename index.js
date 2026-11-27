const INSTAGRAM_URL = "https://instagram.com/immszkyy";
const WHATSAPP_URL = "https://wa.me/628138964075?text=Halo%20kak,%20saya%20ingin%20order%20desain%20nih.";
const DISCORD_URL = "https://discord.gg/84DdJzUvvy";

const btnIg = document.getElementById("btn-instagram");
const btnWa = document.getElementById("btn-whatsapp");
const btnDc = document.getElementById("btn-discord");
if (btnIg) btnIg.href = INSTAGRAM_URL;
if (btnWa) btnWa.href = WHATSAPP_URL;
if (btnDc) btnDc.href = DISCORD_URL;

/* Testimonials (optimized WebP avatars with explicit dimensions) */
const testimonialTrack = document.getElementById("testimonialTrack");

const testimonials = [
    { name: "eight.explorer", avatar: "eighte.webp", rating: 5, msg: "Desainnya keren banget, revisinya cepat." },
    { name: "qil.frfr", avatar: "aqill.webp", rating: 5, msg: "HOOLLYY SHII, thanks so much twin. berguna banget buat bazar nanti" },
    { name: "Rafa Rizqi", avatar: "rafajago.webp", rating: 5, msg: "responnya cepat, hasilnya sangat memuaskan. ga nyesel sih pilih design disini" },
    { name: "Ghina", avatar: "ghina.webp", rating: 4, msg: "baguss hasilnyaa, pelayanannya juga ramah" },
    { name: "Clementdav", avatar: "clementdav.webp", rating: 5, msg: "Thank uuu woii, actually kerenn bgt" },
    { name: "cornercrocs", avatar: "corner.webp", rating: 5, msg: "Wow, bagus sekali. saya puas dengan hasil ini, terimakasih kak!" },
    { name: "Molfordan", avatar: "scioss.webp", rating: 5, msg: "Kelasss kinkk. keren parah gilaa" },
    { name: "Nazifah", avatar: "nazifah.webp", rating: 5, msg: "okay, thank u so much yaa. u sgt berjasa today" },
    { name: "Lava Hosting", avatar: "lava.webp", rating: 5, msg: "Sip, bagus hasilnya. terimakasih banyak ya kak" },
    { name: "Chandra Hartono", avatar: "chandra.webp", rating: 5, msg: "Design website nya bagus dan clean, semoga bisa improve buat figma biar lebih gampang" }
];

function buildTestimonialCard(item) {
    return `
<div class="testimonial-item">
<img
src="./assets/${item.avatar}"
alt="${item.name}"
class="testimonial-avatar"
width="56"
height="56"
loading="lazy"
decoding="async"
> <div class="testimonial-body">
<p class="testimonial-name">${item.name}</p>
<p class="testimonial-rating">${"★".repeat(item.rating)}</p>
<p class="testimonial-msg">"${item.msg}"</p>
</div>
</div>
`;
}

if (testimonialTrack) {
    const cardsHTML = testimonials.map(buildTestimonialCard).join("");
    /* Digandakan agar loop scroll terlihat seamless (infinite) */
    testimonialTrack.innerHTML = cardsHTML + cardsHTML;
}

/* Lazy-load decorative #orderText fonts and cycle ONLY when #payment is in view */
const orderText = document.getElementById("orderText");
const paymentSection = document.getElementById("payment");

const fonts = [
    "Poppins",
    "Bebas Neue",
    "Playfair Display",
    "Caveat",
    "Pacifico",
    "Orbitron",
    "Space Grotesk",
    "Anton",
    "Dancing Script",
    "Abril Fatface",
    "Courier Prime",
    "Permanent Marker"
];

let decorativeFontsLoaded = false;
function loadDecorativeFontsOnce() {
    if (decorativeFontsLoaded) return;
    decorativeFontsLoaded = true;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href =
        "https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Playfair+Display:wght@400;700&family=Caveat:wght@400;700&family=Pacifico&family=Orbitron:wght@400;700&family=Space+Grotesk:wght@300;700&family=Anton&family=Dancing+Script:wght@400;700&family=Abril+Fatface&family=Courier+Prime:wght@400;700&family=Permanent+Marker&display=swap";
    document.head.appendChild(link);
}

if (orderText && paymentSection) {
    let orderTimer = null;
    let paymentVisible = false;

    function syncOrderTimer() {
        const shouldRun = paymentVisible && !document.hidden;
        if (shouldRun && !orderTimer) {
            orderTimer = setInterval(() => {
                const randomFont = fonts[Math.floor(Math.random() * fonts.length)];
                orderText.style.fontFamily = randomFont;
            }, 150);
        } else if (!shouldRun && orderTimer) {
            clearInterval(orderTimer);
            orderTimer = null;
        }
    }

    if ("IntersectionObserver" in window) {
        const fontLoadObs = new IntersectionObserver((entries) => {
            if (entries[0].isIntersecting) {
                loadDecorativeFontsOnce();
                fontLoadObs.disconnect();
            }
        }, { rootMargin: "450px 0px" });
        fontLoadObs.observe(paymentSection);

        const orderVisObs = new IntersectionObserver((entries) => {
            paymentVisible = entries[0].isIntersecting;
            syncOrderTimer();
        }, { threshold: 0.05 });
        orderVisObs.observe(paymentSection);
    } else {
        loadDecorativeFontsOnce();
        paymentVisible = true;
        syncOrderTimer();
    }

    document.addEventListener("visibilitychange", syncOrderTimer);
}

