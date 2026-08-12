console.log("Profile JavaScript Connected");


const profile =
    document.querySelector("#profile");

const updateForm =
    document.querySelector("#updateForm");

const updateMessage =
    document.querySelector("#updateMessage");

const searchForm =
    document.querySelector("#searchForm");

const searchInput =
    document.querySelector("#searchInput");

const searchResults =
    document.querySelector("#searchResults");

const searchMessage =
    document.querySelector("#searchMessage");

const deleteBtn =
    document.querySelector("#deleteBtn");

const logoutBtn =
    document.querySelector("#logoutBtn");

    // ==========================================
// CHANGE PASSWORD
// ==========================================

const passwordForm =
    document.querySelector("#passwordForm");

const passwordMessage =
    document.querySelector("#passwordMessage");


passwordForm.addEventListener(
    "submit",
    async function (e) {

        e.preventDefault();


        const currentPassword =
            document.querySelector(
                "#currentPassword"
            ).value;


        const newPassword =
            document.querySelector(
                "#newPassword"
            ).value;


        const confirmNewPassword =
            document.querySelector(
                "#confirmNewPassword"
            ).value;


        passwordMessage.textContent =
            "Changing password...";


        try {

            const response =
                await fetch(
                    "/change-password",
                    {

                        method: "PUT",

                        headers: {

                            "Content-Type":
                                "application/json"

                        },

                        body: JSON.stringify({

                            currentPassword:
                                currentPassword,

                            newPassword:
                                newPassword,

                            confirmNewPassword:
                                confirmNewPassword

                        })

                    }
                );


            const result =
                await response.json();


            passwordMessage.textContent =
                result.message;


            if (result.success) {

                passwordMessage.className =
                    "success-message";


                passwordForm.reset();

            } else {

                passwordMessage.className =
                    "error-message";

            }


        } catch (error) {

            console.log(
                "Password Change Error:",
                error
            );


            passwordMessage.textContent =
                "Password change failed";


            passwordMessage.className =
                "error-message";

        }

    }
);


// ==========================================
// LOAD PROFILE
// ==========================================

async function loadProfile() {

    try {

        const response =
            await fetch("/profile");


        const result =
            await response.json();


        if (!result.success) {

            window.location.href =
                "/login.html";

            return;

        }


        const user = result.user;


        profile.innerHTML = `

            <div class="profile-info">

                <div class="profile-row">

                    <span>Name</span>

                    <strong>
                        ${user.name}
                    </strong>

                </div>


                <div class="profile-row">

                    <span>Email</span>

                    <strong>
                        ${user.email}
                    </strong>

                </div>


                <div class="profile-row">

                    <span>Phone</span>

                    <strong>
                        ${user.phone}
                    </strong>

                </div>


                <div class="profile-row">

                    <span>Date of Birth</span>

                    <strong>
                        ${user.dob}
                    </strong>

                </div>


                <div class="profile-row">

                    <span>Gender</span>

                    <strong>
                        ${user.gender}
                    </strong>

                </div>

            </div>

        `;


        // Update form mein current values
        document.querySelector("#name").value =
            user.name;

        document.querySelector("#phone").value =
            user.phone;


    } catch (error) {

        console.log(
            "Profile Loading Error:",
            error
        );

        profile.innerHTML =
            "<p>Unable to load profile</p>";

    }

}


loadProfile();


// ==========================================
// UPDATE PROFILE
// ==========================================

updateForm.addEventListener(
    "submit",
    async function (e) {

        e.preventDefault();


        updateMessage.textContent =
            "Updating...";


        const data = {

            name:
                document.querySelector("#name").value,

            phone:
                document.querySelector("#phone").value

        };


        try {

            const response =
                await fetch("/profile", {

                    method: "PUT",

                    headers: {

                        "Content-Type":
                            "application/json"

                    },

                    body:
                        JSON.stringify(data)

                });


            const result =
                await response.json();


            updateMessage.textContent =
                result.message;


            if (result.success) {

                updateMessage.className =
                    "success-message";


                loadProfile();

            } else {

                updateMessage.className =
                    "error-message";

            }


        } catch (error) {

            console.log(error);

            updateMessage.textContent =
                "Update failed";

            updateMessage.className =
                "error-message";

        }

    }
);


// ==========================================
// SEARCH USERS
// ==========================================

searchForm.addEventListener(
    "submit",
    async function (e) {

        e.preventDefault();


        const search =
            searchInput.value.trim();


        if (!search) {

            searchMessage.textContent =
                "Please enter something to search";

            return;

        }


        searchMessage.textContent =
            "Searching...";


        searchResults.innerHTML = "";


        try {

            const response =
                await fetch(
                    `/search?q=${encodeURIComponent(search)}`
                );


            const result =
                await response.json();


            if (!result.success) {

                searchMessage.textContent =
                    result.message;

                return;

            }


            searchMessage.textContent =
                `${result.users.length} user(s) found`;


            if (result.users.length === 0) {

                searchResults.innerHTML = `

                    <div class="no-result">

                        No users found.

                    </div>

                `;

                return;

            }


            result.users.forEach(function (user) {

                const userCard =
                    document.createElement("div");


                userCard.className =
                    "user-result";


                userCard.innerHTML = `

                    <h3>
                        ${user.name}
                    </h3>

                    <p>
                        Email: ${user.email}
                    </p>

                    <p>
                        Phone: ${user.phone}
                    </p>

                `;


                searchResults.appendChild(
                    userCard
                );

            });


        } catch (error) {

            console.log(
                "Search Error:",
                error
            );

            searchMessage.textContent =
                "Search failed";

        }

    }
);


// ==========================================
// DELETE ACCOUNT
// ==========================================

deleteBtn.addEventListener(
    "click",
    async function () {


        const confirmation =
            confirm(
                "Are you sure you want to permanently delete your account?"
            );


        if (!confirmation) {

            return;

        }


        try {

            const response =
                await fetch("/profile", {

                    method: "DELETE"

                });


            const result =
                await response.json();


            if (result.success) {

                alert(
                    "Your account has been deleted."
                );


                window.location.href =
                    "/login.html";


            } else {

                alert(
                    result.message
                );

            }


        } catch (error) {

            console.log(error);

            alert(
                "Delete failed"
            );

        }

    }
);


// ==========================================
// LOGOUT
// ==========================================

logoutBtn.addEventListener(
    "click",
    async function () {

        try {

            const response =
                await fetch("/logout", {

                    method: "POST"

                });


            const result =
                await response.json();


            if (result.success) {

                window.location.href =
                    "/login.html";

            } else {

                alert(
                    result.message
                );

            }


        } catch (error) {

            console.log(error);

            alert(
                "Logout failed"
            );

        }

    }
);