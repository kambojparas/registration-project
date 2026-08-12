const form = document.querySelector("#loginForm");

const message = document.querySelector("#message");


form.addEventListener("submit", async function (e) {

    e.preventDefault();


    const formData = new FormData(form);

    const data = Object.fromEntries(formData);


    try {

        const response = await fetch("/login", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(data)

        });


        const result = await response.json();


        message.textContent = result.message;


        if (result.success) {

            message.style.color = "green";

            window.location.href = "/profile.html";

        } else {

            message.style.color = "red";

        }


    } catch (error) {

        console.log(error);

        message.textContent =
            "Something went wrong";

        message.style.color = "red";

    }

});