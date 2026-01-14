import express from 'express'
import { rateLimit,ipKeyGenerator } from 'express-rate-limit'
import { createClient } from "redis"
import cors from 'cors'

const app= express();
app.use(express.json());
app.use(cors())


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
   const {otp, email, newPassword, token}=req.body;
   console.log(newPassword);
   
    if(!otp || !email) return "Please enter otp";
    console.log(otp);
    const value= await client.get(`otp:${email}`);
    console.log(token);

    let formData=new FormData();
    formData.append('secret',"0x4AAAAAACMdZuiiDJoBD2HEOK0KmPEPTq0");
    formData.append("token",token)

    const url="https://challenges.cloudflare.com/turnstile/v0/siteverify";

    const result = await fetch(url, {
		body: formData,
		method: 'POST',
	});
  const challengeSucceeded = await result.json();
  console.log(challengeSucceeded.success);
  if(!challengeSucceeded.success){
    return res.status(403).json({
        message:"invalid captcha"
    })
  }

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