const tableBody = document.querySelector("#reportTable tbody");

async function filterReports() {
  let from = document.getElementById("fromDate").value;
  let to = document.getElementById("toDate").value;

  if (!from || !to) {
    alert("Select both dates");
    return;
  }

  // ✅ correct format
  from = new Date(from).toISOString().split("T")[0];
  to = new Date(to).toISOString().split("T")[0];

  console.log(`/report?fromDate=${from}&toDate=${to}`); // debug

  const response = await fetch(`/report?fromDate=${from}&toDate=${to}`);
  const data = await response.json();

  console.log(data); // 🔥 IMPORTANT

  tableBody.innerHTML = "";

  let totalSales = 0;
  let totalIssued = 0;

  data.forEach(row => {
    const date = row.TXN_DATE.split("T")[0];   // ✅ FIXED
    const medicine = row.MEDICINE_NAME;
    const type = row.TXN_TYPE;               // ✅ FIXED
    const qty = row.QUANTITY;
    const reg = row.STUDENT_ID || "-";
    const name = row.STUDENT_NAME || "-";

    if (type === "Sale") totalSales += qty;
    else totalIssued += qty;

    tableBody.innerHTML += `
      <tr>
        <td>${date}</td>
        <td>${medicine} (${type})</td>
        <td>${qty}</td>
        <td>${reg}</td>
        <td>${name}</td>
      </tr>
    `;
  });

  tableBody.innerHTML += `
    <tr style="font-weight:bold;">
      <td colspan="4">Total Sold</td>
      <td>${totalSales}</td>
    </tr>
    <tr style="font-weight:bold;">
      <td colspan="4">Total Issued</td>
      <td>${totalIssued}</td>
    </tr>
  `;
}