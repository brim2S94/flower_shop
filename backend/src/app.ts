import express, { type Express, type Request, type Response } from "express";

const port = 5000;

const app: Express = express();

app.get("/", (req: Request, res: Response) => {
    res.send("Hello World!");
});

app.listen(port);
