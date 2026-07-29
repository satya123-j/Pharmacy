const tableBody = document.getElementById("stockTable");

window.onload = loadStock;

async function loadStock() {
    try {
        const response = await fetch("/medicines");
        const medicines = await response.json();

        tableBody.innerHTML = "";

        medicines.forEach(m => {
            const qty = Number(m.STOCK_QUANTITY); // ensure number

            const out = qty <= 0;        // 🔥 FIX: handle negative also
            const low = qty > 0 && qty < 10;

            let statusText = "";
            let statusColor = "";

            if (out) {
                statusText = "Out of Stock";
                statusColor = "red";
            } else if (low) {
                statusText = "Low Stock";
                statusColor = "orange";
            } else {
                statusText = "Available";
                statusColor = "green";
            }

            tableBody.innerHTML += `
                <tr>
                    <td>${m.MEDICINE_ID}</td>
                    <td>${m.NAME}</td>
                    <td>${m.CATEGORY}</td>
                    <td>${qty}</td>
                    <td style="color:${statusColor}; font-weight:bold;">
                        ${statusText}
                    </td>
                </tr>
            `;
        });

    } catch (error) {
        console.error("Error loading stock:", error);
    }
}


