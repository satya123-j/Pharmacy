function validateLogin() {
    var branch = document.getElementById("branch").value;
    var username = document.getElementById("username").value;
    var password = document.getElementById("password").value;

    // Allowed branches
    var branches = [
        "VIT Vellore",
        "VIT Chennai",
        "VIT Bangalore",
        "VIT Bhopal"
    ];

    // Check branch
    if (!branches.includes(branch)) {
        alert("Please enter a valid VIT branch");
        return false;
    }

    // Check login
    if (username === "admin" && password === "admin123") {
        alert("Login successful");
        window.location.href = "dashboard.html";
        return false; // stop form reload
    } else {
        alert("Invalid username or password");
        return false;
    }
}


function attack(element) {
    element.classList.add("attack");

    setTimeout(() => {
        element.classList.remove("attack");
    }, 400);
}