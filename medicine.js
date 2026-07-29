// 🔥 LOAD MEDICINES
window.onload = loadMedicines;

async function loadMedicines() {
    try {
        const response = await fetch("/medicines");
        const medicines = await response.json();

        const tbody = document.getElementById("medicineTableBody");
        tbody.innerHTML = "";

        medicines.forEach(m => {
            tbody.innerHTML += `
                <tr>
                    <td>${m.MEDICINE_ID}</td>
                    <td>${m.NAME}</td>
                    <td>${m.CATEGORY}</td>
                    <td>${m.PRICE}</td>
                    <td>${m.STOCK_QUANTITY}</td>
                    <td>${new Date(m.EXPIRY_DATE).toLocaleDateString()}</td>

                    <td>
                        <button class="delete-btn" data-id="${m.MEDICINE_ID}">
                            ❌ Delete
                        </button>
                    </td>

                    <td>${m.LOCATION || "N/A"}</td>
                </tr>
            `;
        });

    } catch (error) {
        console.error("Error loading medicines:", error);
    }
}


// 🔥 DELETE
document.addEventListener("click", async function (e) {
    const btn = e.target.closest(".delete-btn");
    if (!btn) return;

    const id = btn.dataset.id;

    if (!confirm("Delete this medicine?")) return;

    try {
        const res = await fetch(`/medicine/${id}`, {
            method: "DELETE"
        });

        if (!res.ok) {
            alert("Delete failed");
            return;
        }

        loadMedicines(); // 🔥 refresh table

    } catch (err) {
        alert("Error deleting");
    }
});


// 🔥 ADD MEDICINE
document.getElementById("medicineForm").addEventListener("submit", async function (e) {
    e.preventDefault();

    const med = {
        id: medId.value,
        name: medName.value,
        category: category.value,
        price: price.value,
        quantity: quantity.value,
        expiry: expiry.value,
        loc: loc.value
    };

    try {
        const response = await fetch("/add-medicine", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(med)
        });

        if (response.ok) {
            alert("Medicine added successfully!");
            this.reset();
            loadMedicines();
        } else {
            alert("Error adding medicine");
        }

    } catch (error) {
        console.error(error);
        alert("Server error");
    }
});

function goToUpdatePage() {
    const id = prompt("Enter Medicine ID to update:");
    if (!id) return;

    window.location.href = `update-medicine.html?id=${id}`;
}