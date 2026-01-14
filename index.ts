import express from 'express'
import { rateLimit,ipKeyGenerator } from 'express-rate-limit'
import { createClient } from "redis"


const app= express();
app.use(express.json());


const client = await createClient()
  .on("error", (err) => console.log("Redis Client Error", err))
  .connect();


app.post("/opt",async(req,res)=>{

    const email=req.body.email;
    if(!email){
        res.status(400).json({
            message:"please enter email"
        })
        return;
    }

    const requestKey=`otp_req:${email}`;
    console.log(requestKey);
    const otpKey=`otp:${email}`

    let requestCount= await client.incr(requestKey);
    if(requestCount===1){
        await client.expire(requestKey,600)
    }

    if(requestCount>3){
        return res.status(429).json({
            message:"OTP request limi exceeded, try again later"
        })
    }

    const otp=Math.floor(10000+Math.random()*9000).toString();
    
    await client.set(otpKey, otp, {
        EX:300
    })

    res.status(200).json({
        message:"the otp generated is",
        otp:otp,
        attemptLeft: 3-requestCount
    })


})


app.post("/verify-otp", async(req,res)=>{
    const otp=req.body.otp;
    const email=req.body.email;
    if(!otp || !email) return "Please enter otp";

    const value= await client.get(`otp:${email}`);
    
    if(otp!==value){
      return  res.status(400).json({
            message:"invalid otp "
        })
    }else{
        
          res.status(200).json({
            message:"otp verified successfully"
        })

        await client.del(`otp:${email}`)
        
    }
    
})



app.listen(3000, ()=>{
    console.log("the app is listening to port 3000");
})