const tableBody = document.querySelector("#historyTable tbody");
const grandTotalEl = document.getElementById("grandTotal");

async function searchHistory() {
  const id = document.getElementById("studentId").value;
  const name = document.getElementById("studentName").value;
  const from = document.getElementById("fromDate").value;
  const to = document.getElementById("toDate").value;

  if (!id || !name || !from || !to) {
    alert("Fill all fields");
    return;
  }

  try {
    const response = await fetch(
      `/student-history?studentId=${id}&studentName=${name}&fromDate=${from}&toDate=${to}`
    );

    const data = await response.json();

    tableBody.innerHTML = "";
    let grandTotal = 0;

    if (data.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="5">No records found</td></tr>`;
      grandTotalEl.innerHTML = "";
      return;
    }

    data.forEach(row => {
      const date = row.TXN_DATE.split("T")[0];
      const medicine = row.MEDICINE_NAME;
      const qty = row.QUANTITY;
      const price = row.PRICE;
      const total = row.TOTAL;
      const type = row.TYPE;

      grandTotal += total;

      tableBody.innerHTML += `
        <tr>
          <td>${date}</td>
          <td>${medicine} (${type})</td>
          <td>${qty}</td>
          <td>₹${price}</td>
          <td>₹${total}</td>
        </tr>
      `;
    });

    grandTotalEl.innerHTML = `Total Amount: ₹${grandTotal}`;

  } catch (err) {
    console.error(err);
    alert("Error fetching history");
  }
}