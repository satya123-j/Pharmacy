document.getElementById("issueForm").addEventListener("submit", async function (e) {
    e.preventDefault();

    let reg = document.getElementById("studentId").value;
    let name = document.getElementById("studentName").value;
    let medicine_id = document.getElementById("medicineId").value;
    let med = document.getElementById("medicineName").value;
    let qty = document.getElementById("issueQty").value;
    let date = new Date().toLocaleDateString();

    try {
        const response = await fetch("/issue", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                studentId: reg,
                studentName: name,
                medicine_id: parseInt(medicine_id),
                quantity: parseInt(qty)
            })
        });

        const result = await response.text();

        if (response.ok) {

            let table = document.getElementById("issueTable");
            let row = table.insertRow();

            row.innerHTML = `
                <td>${reg}</td>
                <td>${name}</td>
                <td>${med}</td>
                <td>${qty}</td>
                <td>${date}</td>
            `;

            alert(result);
            document.getElementById("issueForm").reset();

        } else {
            alert("Error  medicine out of stock or insufficient quantity");
        }

    } catch (error) {
        console.error(error);
        alert("Server error");
    }
});
// 🔥 AUTO FILL MEDICINE NAME WHEN ID ENTERED
document.getElementById("medicineId").addEventListener("input", async function () {

    const medId = this.value;

    if (!medId) return;

    try {
        const res = await fetch(`/medicine/${medId}`);
        
        if (!res.ok) return;

        const data = await res.json();

        document.getElementById("medicineName").value = data.NAME;

    } catch (err) {
        console.error("Autofill error:", err);
    }
});