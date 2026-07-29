// 🔥 Autofill medicine name and price
async function fetchMedicine() {
    const medId = document.getElementById("medId").value;

    if (!medId) return;

    try {
        const response = await fetch(`/medicine/${medId}`);

        if (!response.ok) {
            alert("Medicine not found");
            return;
        }

        const data = await response.json();

        document.getElementById("medName").value = data.NAME;
        document.getElementById("price").value = data.PRICE;

    } catch (error) {
        console.error(error);
        alert("Error fetching medicine");
    }
}
function calculateTotal() {
    const price = Number(document.getElementById("price").value);
    const qty = Number(document.getElementById("issueQty").value);
    const amountDisplay = document.getElementById("totalAmountDisplay");

    if (price > 0 && qty > 0) {
        const total = price * qty;
        amountDisplay.innerHTML = `💰 Total Amount: <strong>₹${total}</strong>`;
    } else {
        amountDisplay.innerHTML = "";
    }
}

// 🔥 Sale Medicine
async function issueMedicine() {
    const studentId = document.getElementById("studentId").value.trim();
    const studentName = document.getElementById("studentName").value.trim();
    const medicine_id = Number(document.getElementById("medId").value);
    const quantity = Number(document.getElementById("issueQty").value);

    const amountDisplay = document.getElementById("totalAmountDisplay");
    const message = document.getElementById("message");

    if (!studentId || !studentName || !medicine_id || quantity <= 0) {
        alert("Please enter valid details");
        return;
    }

    try {
        const response = await fetch("/sale", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                studentId,
                studentName,
                medicine_id,
                quantity
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            alert(errorText);
            return;
        }

        const data = await response.json();

        amountDisplay.innerHTML =
            `💰 Total Amount: <strong>₹${data.totalAmount}</strong>`;

        message.innerText = "✅ Sale completed successfully!";
        message.style.color = "green";

    } catch (error) {
        console.error(error);
        alert("Error processing sale");
    }
}





