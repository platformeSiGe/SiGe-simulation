// تحديد الوحدات للعناوين
function getUnit(v) {
    if (v === 'rho') return document.getElementById('unitRho').value;
    const others = document.getElementById('unitOthers').value;
    if (['c11', 'c12', 'c44', 'B', 'G', 'E'].includes(v)) return (others === 'GPa_ms' ? 'GPa' : 'Pa');
    if (['VL', 'VT', 'VR'].includes(v)) return (others === 'GPa_ms' ? 'm/s' : 'cm/s');
    return "";
}

// طلب الحساب من السيرفر
async function computeY(varKey, x, P, T) {
    const unitRho = document.getElementById('unitRho').value;
    const unitOthers = document.getElementById('unitOthers').value;

    try {
        const response = await fetch('/api/calculate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ varKey, x, P, T, unitRho, unitOthers })
        });
        const data = await response.json();
        return data.result;
    } catch (e) {
        console.error("Erreur de calcul:", e);
        return 0;
    }
}

document.getElementById('lancerBtn').onclick = async () => {
    document.getElementById('bodyPage').classList.remove('initial-view');
    document.getElementById('resultsContainer').classList.remove('hidden');

    const v = document.getElementById('currentVar').value;
    const unitY = getUnit(v);
    
    // جلب المدخلات
    const tParams = [+document.getElementById('tMin').value, +document.getElementById('tMax').value, +document.getElementById('tStep').value];
    const pParams = [+document.getElementById('pMin').value, +document.getElementById('pMax').value, +document.getElementById('pStep').value];
    const xParams = [+document.getElementById('xMin').value, +document.getElementById('xMax').value, +document.getElementById('xStep').value];
    
    const yTScale = [+document.getElementById('yTMin').value, +document.getElementById('yTMax').value];
    const pYScale = [+document.getElementById('yPMin').value, +document.getElementById('yPMax').value];

    let xRange = [];
    for(let x = xParams[0]; x <= xParams[1] + 0.0001; x = parseFloat((x + xParams[2]).toFixed(2))) {
        xRange.push(x);
    }

    // 1. دراسة الحرارة
    let tData = [];
    for(let t = tParams[0]; t <= tParams[1]; t += tParams[2]) {
        let row = { label: t };
        for (let x of xRange) {
            row[x] = await computeY(v, x, pParams[0], t);
        }
        tData.push(row);
    }
    renderTable('tableTemp', tData, xRange, 'T (K)');
    draw2D('plotTemp', tData, xRange, 'Température T (K)', `${v.toUpperCase()} (${unitY})`, `Variation Thermique (P=${pParams[0]} GPa)`, yTScale);

    // 2. دراسة الضغط
    let pData = [];
    for(let p = pParams[0]; p <= pParams[1]; p += pParams[2]) {
        let row = { label: p };
        for (let x of xRange) {
            row[x] = await computeY(v, x, p, tParams[0]);
        }
        pData.push(row);
    }
    renderTable('tablePress', pData, xRange, 'P (GPa)');
    draw2D('plotPress', pData, xRange, 'Pression P (GPa)', `${v.toUpperCase()} (${unitY})`, `Variation Barométrique (T=${tParams[0]} K)`, pYScale);

    window.scrollTo({ top: document.getElementById('resultsContainer').offsetTop - 20, behavior: 'smooth' });
};

function renderTable(id, data, xRange, col1) {
    let html = `<table><tr><th>${col1} / x</th>` + xRange.map(x => `<th>x=${x}</th>`).join('') + `</tr>`;
    data.forEach(d => {
        html += `<tr><td><strong>${d.label}</strong></td>` + xRange.map(x => `<td>${d[x]}</td>`).join('') + `</tr>`;
    });
    document.getElementById(id).innerHTML = html + `</table>`;
}

function draw2D(id, data, xRange, xTitle, yTitle, title, yScale) {
    let traces = xRange.map(x => ({
        x: data.map(d => d.label), 
        y: data.map(d => d[x]),
        name: `x=${x}`, 
        type: 'scatter', 
        mode: 'lines+markers'
    }));
    
    let layout = { 
        title: title, 
        xaxis: { title: xTitle, gridcolor: '#f0f0f0' }, 
        yaxis: { title: yTitle, gridcolor: '#f0f0f0' },
        paper_bgcolor: 'white', 
        plot_bgcolor: 'white'
    };

    if (yScale && !isNaN(yScale[0]) && !isNaN(yScale[1]) && yScale[0] !== yScale[1]) {
        layout.yaxis.range = yScale;
    }

    Plotly.newPlot(id, traces, layout);
}

// تصدير PDF
document.getElementById('pdfBtn').onclick = async () => {
    try {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        const v = document.getElementById('currentVar').options[document.getElementById('currentVar').selectedIndex].text;
        
        doc.setFontSize(16); 
        doc.setTextColor(0, 82, 204);
        doc.text("Plateforme de Simulation Scientifique SiGe", 15, 20);
        
        doc.setFontSize(11); 
        doc.setTextColor(80);
        doc.text(`Date du Rapport : ${new Date().toLocaleDateString()}`, 15, 30);
        doc.text(`Heure : ${new Date().toLocaleTimeString()}`, 15, 37);
        doc.text(`Paramètre Physique : ${v}`, 15, 44);
        doc.line(15, 48, 195, 48);

        doc.autoTable({ html: '#tableTemp table', startY: 55 });
        const imgT = await Plotly.toImage('plotTemp', { format: 'png', width: 700, height: 400 });
        doc.addImage(imgT, 'PNG', 15, doc.lastAutoTable.finalY + 10, 180, 80);

        doc.addPage();
        doc.autoTable({ html: '#tablePress table', startY: 20 });
        const imgP = await Plotly.toImage('plotPress', { format: 'png', width: 700, height: 400 });
        doc.addImage(imgP, 'PNG', 15, doc.lastAutoTable.finalY + 10, 180, 80);

        doc.save(`Rapport_Simulation_SiGe.pdf`);
    } catch (e) {
        alert("يرجى الضغط على 'Lancer l'expérience' أولاً قبل تحميل PDF.");
    }
};