import { Turnstile } from '@marsidev/react-turnstile'

import './App.css'
import axios from 'axios'
import { useRef, useState } from 'react'

function App() {
  const [token, setToken] = useState("");
  const otpRef= useRef<string>("")

  return (
    <>
      <input ref={otpRef} placeholder='OTP'></input>
      <input placeholder='New password'></input>

      <Turnstile onSuccess={(token) => {
        setToken(token)
      }} siteKey='0x4AAAAAACMdZsPH-ABwfmhc' />

      <button onClick={() => {
        const otp=otpRef.current.value;
        axios.post("http://localhost:3000/verify-otp", {
          email: "dilli@gmail.com",
          otp: otp,
          token: token,
        })
      }}>Update password</button>
    </>
  )
}

export default App