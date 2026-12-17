import useEmail from "../Hooks/useEmail";
import { useState } from "react";
import { motion as Motion } from "framer-motion";
import { Helmet } from "react-helmet-async";
import {
  FaEnvelope,
  FaPaperPlane,
  FaQuestionCircle,
  FaBug,
} from "react-icons/fa";
import Card from "../Components/UI/Card";
import Button from "../Components/UI/Button";
import Input from "../Components/UI/Input";
import Textarea from "../Components/UI/Textarea";
import Select from "../Components/UI/Select";

const Contact = () => {
  const { send, busy, sent, error } = useEmail();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    category: "",
    message: "",
  });
  const contactInfo = [{
    icon: FaEnvelope,
    title: "Email Support",
    details: "Use the contact form below",
    description: "Include your order number if you have one.",
    color: "text-green-500",
  }];

  const supportCategories = [
    { value: "general", label: "General Inquiry" },
    { value: "order", label: "Order Support" },
    { value: "chef", label: "Chef Application" },
    { value: "technical", label: "Technical Issue" },
    { value: "billing", label: "Billing Question" },
    { value: "feedback", label: "Feedback & Suggestions" },
  ];

  const quickHelp = [
    {
      icon: FaQuestionCircle,
      title: "FAQ",
      description: "Find answers to common questions",
      link: "/help",
    },
    {
      icon: FaBug,
      title: "Report Issue",
      description: "Report bugs or technical problems",
      link: "#message",
    },
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (await send("contact", formData)) {
      setFormData({ name: "", email: "", subject: "", category: "", message: "" });
    }
  };

  return (
    <>
      <Helmet>
        <title>Contact Us | LocalChefBazaar - Get in Touch</title>
        <meta
          name="description"
          content="Contact LocalChefBazaar for support, questions, or feedback. We're here to help with orders, chef applications, and more."
        />
      </Helmet>

      <main className="min-h-screen">
        {/* Hero Section */}
        <section className="py-20 bg-gradient-to-br from-orange-50 via-white to-amber-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
          <div className="max-w-6xl mx-auto px-4">
            <Motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="text-center mb-16"
            >
              <h1 className="text-5xl md:text-6xl font-black text-gray-900 dark:text-white mb-6">
                Get in <span className="text-orange-600">Touch</span>
              </h1>
              <p className="text-xl md:text-2xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto leading-relaxed">
                We're here to help! Whether you have questions, need support, or
                want to share feedback, our team is ready to assist you.
              </p>
            </Motion.div>
          </div>
        </section>

        {/* Contact Info & Form Section */}
        <section className="py-20 bg-white dark:bg-gray-900">
          <div className="max-w-7xl mx-auto px-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
              {/* Contact Information */}
              <div className="lg:col-span-1">
                <Motion.div
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.8 }}
                >
                  <h2 className="text-3xl font-black text-gray-900 dark:text-white mb-8">
                    Contact Information
                  </h2>

                  <div className="space-y-6 mb-12">
                    {contactInfo.map((info, index) => (
                      <div key={index} className="flex items-start gap-4">
                        <div
                          className={`flex-shrink-0 w-12 h-12 bg-gray-100 dark:bg-gray-800 rounded-xl flex items-center justify-center`}
                        >
                          <info.icon className={`text-xl ${info.color}`} />
                        </div>
                        <div>
                          <h3 className="font-bold text-gray-900 dark:text-white mb-1">
                            {info.title}
                          </h3>
                          <p className="text-gray-900 dark:text-white font-semibold mb-1">
                            {info.details}
                          </p>
                          <p className="text-gray-600 dark:text-gray-300 text-sm">
                            {info.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Quick Help */}
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
                    Quick Help
                  </h3>
                  <div className="space-y-4 mb-8">
                    {quickHelp.map((help, index) => (
                      <a
                        key={index}
                        href={help.link}
                        className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-800 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors group"
                      >
                        <help.icon className="text-orange-600 group-hover:scale-110 transition-transform" />
                        <div>
                          <div className="font-semibold text-gray-900 dark:text-white">
                            {help.title}
                          </div>
                          <div className="text-sm text-gray-600 dark:text-gray-300">
                            {help.description}
                          </div>
                        </div>
                      </a>
                    ))}
                  </div>

                </Motion.div>
              </div>

              {/* Contact Form */}
              <div className="lg:col-span-2">
                <Motion.div
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.8, delay: 0.2 }}
                >
                  <Card className="[overflow-wrap:anywhere] p-4 sm:p-8">
                    <Card.Title size="lg" className="mb-6">
                      Send us a Message
                    </Card.Title>

                    <form id="message" onSubmit={handleSubmit} className="space-y-6 scroll-mt-24">
                      <fieldset disabled={busy} className="min-w-0 space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <Input
                          label="Full Name"
                          name="name" maxLength={100}
                          value={formData.name}
                          onChange={handleInputChange}
                          placeholder="Enter your full name"
                          required
                        />
                        <Input
                          label="Email Address"
                          type="email"
                          name="email" maxLength={254}
                          value={formData.email}
                          onChange={handleInputChange}
                          placeholder="Enter your email"
                          required
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <Select
                          label="Category"
                          name="category"
                          value={formData.category}
                          onChange={handleInputChange}
                          options={supportCategories}
                          placeholder="Select a category"
                          required
                        />
                        <Input
                          label="Subject"
                          name="subject" maxLength={150}
                          value={formData.subject}
                          onChange={handleInputChange}
                          placeholder="Brief subject line"
                          required
                        />
                      </div>

                      <Textarea
                        label="Message"
                        name="message"
                        value={formData.message}
                        onChange={handleInputChange}
                        placeholder="Tell us how we can help you..."
                        rows={6}
                        maxLength={1000}
                        showCharCount
                        required
                      />

                      </fieldset>
                      {error && <p role="alert" className="text-red-700 dark:text-red-300">{error}</p>}
                      {sent && <p role="status" className="text-green-700 dark:text-green-300">Thank you! Your message was accepted for delivery.</p>}
                      <Button
                        type="submit" loading={busy}
                        variant="primary"
                        size="lg"
                        fullWidth
                        rightIcon={<FaPaperPlane />}
                      >
                        {busy ? "Sending..." : "Send message"}
                      </Button>
                    </form>
                  </Card>
                </Motion.div>
              </div>
            </div>
          </div>
        </section>

      </main>
    </>
  );
};

export default Contact;
