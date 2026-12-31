const test = require("node:test");
const assert = require("node:assert");
const { chatLimiter } = require("./rateLimiter.js");


test("the result is 429 when the user operates 11 times", () => {
    let passed = 0;
    const req = { user: { id: "Alice"}};
    const res = {
        set(){},
        status(code){
            this.statusCode = code;
            return this;
        },
        json(){}
    }
    const next = () => { passed += 1 };
        
    for(let i = 0; i < 11; i++){
        chatLimiter(req, res, next);
    }
    assert.strictEqual(passed, 10);
    assert.strictEqual(res.statusCode, 429);
});
test("Different users do not share the same usage", () => {
    let passed = 0;
    const reqBob = { user: { id: "Bob"}};
    const reqCat = { user: { id: "Cat"}};
    const res = {
        set(){},
        status(code){
            this.statusCode = code;
            return this;
        },
        json(){}
    }
    const next = () => {
        passed += 1;
    }
    for(let i = 0; i < 10; i++){
        chatLimiter(reqBob, res, next);
    }
    chatLimiter(reqCat, res, next);
    assert.strictEqual(passed, 11);
    assert.strictEqual(res.statusCode, undefined);
});
test("Reset rateBucket after 60s", (t) => {
    t.mock.timers.enable({ apis: ["Date"] }); 
    let passed = 0;
    const req = { user: { id: "Annie"}};
    const res = {
        set(){},
        status(code){
            this.statusCode = code;
            return this;
        },
        json(){}
    }
    const next = () => { passed += 1 };
    for(let i = 0; i < 11; i++){
        chatLimiter(req, res, next);
    }
    assert.strictEqual(passed, 10);
    t.mock.timers.tick(60000);
    chatLimiter(req, res, next);
    assert.strictEqual(passed, 11);

});