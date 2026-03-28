// --- Setup TM Audio (Optimizando 2 clases: Prender/Aplauso, Apagar/Silbido) ---
const URL = "https://teachablemachine.withgoogle.com/models/wvnoNM-28/";
let recognizer;
let isListening = false;
let classLabels = [];

async function createModel() {
    const checkpointURL = URL + "model.json";
    const metadataURL = URL + "metadata.json";
    const recognizerInst = speechCommands.create(
        "BROWSER_FFT",
        undefined,
        checkpointURL,
        metadataURL
    );
    await recognizerInst.ensureModelLoaded();
    return recognizerInst;
}

async function toggleMic() {
    let btn = document.getElementById("mic-btn");
    let statusSpan = document.getElementById("mic-status").querySelector("span");
    
    if (isListening) {
        recognizer.stopListening();
        isListening = false;
        statusSpan.innerText = "Inactivo";
        statusSpan.className = "status-badge error";
        btn.innerText = "Invocar Micrófono";
    } else {
        if (!recognizer) {
            btn.innerText = "Canalizando modelo...";
            try {
                recognizer = await createModel();
                classLabels = recognizer.wordLabels();
                
                let debugHTML = "<strong>Energías detectables:</strong><br>";
                classLabels.forEach(l => {
                    if (l !== "Background Noise" && l !== "_background_noise_") {
                        debugHTML += `<span style="color:#aaa; margin: 0 5px;">[${l}]</span>`;
                    }
                });
                document.getElementById("debug-classes").innerHTML = debugHTML;
            } catch (err) {
                console.error("Error al cargar dimensiones ocultas (modelo):", err);
                btn.innerText = "El ritual falló (Error)";
                return;
            }
        }
        
        btn.innerText = "Romper Vínculo (Apagar Mic)";
        statusSpan.innerText = "Escuchando...";
        statusSpan.className = "status-badge success";
        isListening = true;
        
        recognizer.listen(result => {
            const scores = result.scores;
            let maxScore = 0;
            let maxLabel = "";
            let debugHTML = "";
            
            for (let i = 0; i < classLabels.length; i++) {
                const classPrediction = classLabels[i];
                const score = scores[i];
                
                // Colorize debug based on strength, hide noise
                if (classPrediction !== "Background Noise" && classPrediction !== "_background_noise_") {
                    let strengthColor = score > 0.90 ? "#ffcc00" : "#555";
                    debugHTML += `<div style="display:inline-block; margin: 2px 10px; color:${strengthColor}; font-weight:bold;">${classPrediction}: ${Math.round(score*100)}%</div>`;
                }
                
                if (score > maxScore) {
                    maxScore = score;
                    maxLabel = classPrediction;
                }
            }
            document.getElementById("debug-classes").innerHTML = debugHTML;
            
            // Umbral estricto para evitar activaciones accidentales (90%)
            if (maxScore >= 0.90) {
                document.getElementById("prediction").querySelector("span").innerText = maxLabel;
                document.getElementById("confidence-bar").style.width = (maxScore * 100) + "%";
                processAudioAction(maxLabel);
            }
            
        }, {
            includeSpectrogram: true,
            probabilityThreshold: 0.90,
            invokeCallbackOnNoiseAndUnknown: true,
            overlapFactor: 0.75 // overlapping higher for much faster response
        });
    }
}

function processAudioAction(label) {
    let l = label.toLowerCase();
    
    // Filtro de ruidos externos
    if (l === "ruido de fondo" || l === "_background_noise_" || l === "background noise" || l.includes("fondo") || l.includes("background")) {
        return; 
    }

    let actionTriggered = false;
    
    // Solo hay dos detecciones directas del "Aplauso" y "Silbido" mapeados a "Prender" y "Apagar"
    if (l.includes("prender") || l.includes("aplauso") || l.includes("encender")) {
        lightsOn = true;
        actionTriggered = true;
    } else if (l.includes("apagar") || l.includes("silbido") || l.includes("chasquido")) {
        lightsOn = false;
        actionTriggered = true;
    }
    
    if (actionTriggered) {
        console.log(`[Magia Detectada]: ${label}`);
        // Detonar relámpago ambiental si se acciona (efecto)
        triggerLightning();
    }
}

// ============================================
// --- P5.JS Animación Fluida y Llamativa ---
// ============================================

let lightsOn = false;
let lightIntensity = 0; 
let fogOffset = 0;
let lightningAlpha = 0;

// Partículas extra para niebla de fondo (Noise-based)
let fogLayers = [];

function setup() {
    let canvasW = min(windowWidth * 0.9, 900);
    let canvasH = min(windowHeight * 0.65, 550);
    
    let canvas = createCanvas(canvasW, canvasH);
    canvas.parent("canvas-container");
    
    // Crear capas de niebla con ruido perlin
    for (let i = 0; i < 3; i++) {
        fogLayers.push({
            y: height * 0.65 + i * 50,
            speed: random(0.002, 0.005),
            offset: random(1000),
            scale: random(0.005, 0.015),
            color: color(150, 130, 160, 40) // Niebla lúgubre
        });
    }
    
    document.getElementById("mic-btn").addEventListener("click", toggleMic);
}

function windowResized() {
    let canvasW = min(windowWidth * 0.9, 900);
    let canvasH = min(windowHeight * 0.65, 550);
    resizeCanvas(canvasW, canvasH);
    
    // Reposicionar capas de niebla
    for (let i = 0; i < fogLayers.length; i++) {
        fogLayers[i].y = height * 0.65 + i * 50;
    }
}

function triggerLightning() {
    lightningAlpha = 255;
}

function draw() {
    // Cielo fluido
    drawSky();
    
    // Manejar relámpagos interactivos o aleatorios
    if (random(1) < 0.002) triggerLightning(); // Relámpagos espontáneos (raros)
    if (lightningAlpha > 0) {
        fill(200, 220, 255, lightningAlpha);
        rect(0, 0, width, height);
        lightningAlpha = lerp(lightningAlpha, 0, 0.15); // Transición más rápida
    }
    
    // Luna majestuosa
    drawMoon();

    // Actualizar intensidad de luz usando LERP y NOISE (Flickering/Fuego)
    let flicker = noise(frameCount * 0.2) * 50; 
    let targetIntensity = lightsOn ? 255 : 0;
    // Transición extremadamente rápida 
    lightIntensity = lerp(lightIntensity, targetIntensity, 0.5);

    // Dibujar base y luces
    drawSilhouetteCastle(lightIntensity, flicker);
    
    // Niebla fluida (Perlin Noise interactivo)
    drawFluidFog();
}

function drawSky() {
    // Gradiente sutil simulado con líneas o rectángulos interpolados
    for (let i = 0; i < height; i+=20) {
        let inter = map(i, 0, height, 0, 1);
        let c = lerpColor(color(10, 5, 20), color(35, 10, 45), inter); // Cielo morado/negro
        fill(c);
        noStroke();
        rect(0, i, width, 20);
    }
}

function drawMoon() {
    push();
    // Centro luna
    let mx = width * 0.8;
    let my = height * 0.25;
    
    // Halo de la luna fluido respirando con "sin"
    let breathe = sin(frameCount * 0.03) * 10;
    
    noStroke();
    // Glow extremo
    for (let i = 3; i > 0; i--) {
        fill(255, 230, 200, 20 - i*5);
        circle(mx, my, 120 + i*60 + breathe);
    }
    // Núcleo lunar
    fill(250, 230, 200, 255);
    circle(mx, my, 100);
    
    // Cráteres oscuros
    fill(220, 200, 180, 150);
    ellipse(mx - 15, my - 20, 30, 25);
    ellipse(mx + 20, my + 10, 40, 30);
    ellipse(mx - 10, my + 25, 20, 20);
    pop();
}

function drawSilhouetteCastle(intensity, flickerOffset) {
    push();
    translate(width/2, height);
    
    // Sombra proyectada del propio castillo
    fill(0, 150);
    ellipse(0, -10, 400, 40);

    // Color base completamente oscuro para dar silueta llamativa
    let castleCol = color(10, 5, 15);
    fill(castleCol);
    stroke(0);
    strokeWeight(2);
    
    // Edificio Central Rediseñado
    rect(-130, -250, 260, 250); 
    
    // Torres Laterales
    rect(-180, -380, 50, 380); 
    rect(130, -380, 50, 380); 
    
    // Pinchos/Picos (Estética Gótica)
    drawRoof(-180, -380, 50, 90);
    drawRoof(130, -380, 50, 90);
    drawRoof(-130, -250, 80, 120);
    drawRoof(50, -250, 80, 120);
    drawRoof(-40, -300, 80, 150); // Torre extra alta en centro

    // Preparar el color interior de las luces estilo vela/fuego maldito
    // Mezclando naranja profundo con amarillo, reduciendo opacidad basado en LERP
    // y alterando brillo base con flickerOffse para efecto orgánico de vela vibrando
    let activeLight = max(0, intensity - flickerOffset);
    let winColorBase = color(255, 120, 0, activeLight); 
    let winColorGlow = color(255, 50, 0, activeLight * 0.6); // Luz roja en bordes interiores

    // Puerta Grande central
    drawGothicDoor(0, 0, 80, 140, winColorBase, activeLight);

    // Ventanas tipo gótico arcos puntiagudos
    drawGothicWindow(-155, -280, 25, 60, winColorBase, winColorGlow, activeLight);
    drawGothicWindow(155, -280, 25, 60, winColorBase, winColorGlow, activeLight);
    drawGothicWindow(-80, -180, 30, 70, winColorBase, winColorGlow, activeLight);
    drawGothicWindow(80, -180, 30, 70, winColorBase, winColorGlow, activeLight);
    drawGothicWindow(0, -210, 35, 80, winColorBase, winColorGlow, activeLight); // Ventana pico

    pop();
}

function drawRoof(x, y, w, h) {
    fill(5, 0, 8); // Techo más negro
    triangle(x, y, x + w, y, x + w/2, y - h);
}

function drawGothicWindow(x, y, w, h, colBase, colGlow, intensityValue) {
    push();
    translate(x, y);
    
    // Agujero oscuro
    fill(0);
    noStroke();
    rect(-w/2, -h/2, w, h);
    triangle(-w/2, -h/2, w/2, -h/2, 0, -h/2 - w); // Arco pico superior

    if (intensityValue > 5) {
        // Efecto halo glow llamativo saliendo de la ventana
        for (let j = 2; j > 0; j--) {
            fill(red(colGlow), green(colGlow), blue(colGlow), alpha(colGlow)/(j*1.5));
            ellipse(0, 0, w*(1+j), h*(1+j*0.5));
        }
        
        // Ventana iluminada
        fill(colBase);
        rect(-w/2 + 2, -h/2 + 2, w - 4, h - 4);
        triangle(-w/2 + 2, -h/2 + 2, w/2 - 2, -h/2 + 2, 0, -h/2 - w + 4); 
    }

    // Barrotes negros (gótico)
    stroke(8, 2, 10);
    strokeWeight(3);
    line(0, -h/2 - w, 0, h/2); // vertical
    line(-w/2, -h/6, w/2, -h/6); // Horizontal superior
    line(-w/2, h/6, w/2, h/6);   // Horizontal inferior
    pop();
}

function drawGothicDoor(x, y, w, h, colBase, intensityValue) {
    push();
    translate(x, y);
    // Marco exterior de la puerta
    fill(0);
    rect(-w/2, -h, w, h);
    arc(0, -h, w, w, PI, 0); // Arco curvo superior clásico
    
    if (intensityValue > 5) {
        // Brillo escapando por los bordes/frendas de la puerta
        strokeWeight(4);
        stroke(red(colBase), green(colBase), blue(colBase), intensityValue);
        // Luz saliendo del centro de forma intermitente
        line(0, -h + 10, 0, -10);
        // Luz bajo la puerta
        line(-w/2 + 5, -2, w/2 - 5, -2);
    }
    
    // Madera y remaches oscuros
    noStroke();
    fill(15, 10, 12);
    rect(-w/2 + 4, -h + 2, w/2 - 6, h - 4); // Mitad izq
    rect(2, -h + 2, w/2 - 6, h - 4); // Mitad der
    
    // Pomos tenebrosos
    fill(5);
    circle(-10, -h/2, 8);
    circle(10, -h/2, 8);
    pop();
}

function drawFluidFog() {
    push();
    noStroke();
    // Usar lerp de ruido para generar niebla procedural y dinámica y extremadamente viva (fluida)
    
    for (let layer of fogLayers) {
        fill(layer.color);
        layer.offset += layer.speed;
        
        beginShape();
        vertex(0, height);
        // Recorrer el ancho en fragmentos y calcular altura Perlin Noise
        for (let x = 0; x <= width; x += 15) {
            let n = noise(x * layer.scale, layer.offset);
            let fogHeight = map(n, 0, 1, -120, 80);
            vertex(x, layer.y + fogHeight);
        }
        vertex(width, height);
        endShape(CLOSE);
    }
    pop();
}
