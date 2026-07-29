const urlParams = new URLSearchParams(window.location.search);
const id = urlParams.get("id");

// 🔥 Load existing data
window.onload = async () => {
    const res = await fetch(`/medicine/${id}`);
    const data = await res.json();

    document.getElementById("id").value = data.MEDICINE_ID;
    document.getElementById("name").value = data.NAME;
    document.getElementById("category").value = data.CATEGORY;
    document.getElementById("price").value = data.PRICE;
    document.getElementById("qty").value = data.STOCK_QUANTITY;
    document.getElementById("expiry").value = data.EXPIRY_DATE.split("T")[0];
};

// 🔥 Update API call
async function updateMedicine() {
    const updated = {
        name: document.getElementById("name").value,
        category: document.getElementById("category").value,
        price: document.getElementById("price").value,
        quantity: document.getElementById("qty").value,
        expiry: document.getElementById("expiry").value
    };

    const res = await fetch(`/medicine/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated)
    });

    if (res.ok) {
        alert("Updated successfully!");
        window.location.href = "medicine.html";
    } else {
        alert("Update failed");
    }
}